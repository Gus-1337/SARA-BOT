import makeWASocket, {
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore,
    Browsers
} from '@whiskeysockets/baileys';
import P from 'pino';
import chalk from 'chalk';
import qrcode from 'qrcode';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { config } from './config.ts';
import { guardarLids } from './lib/lid.ts';
import { reforzarEnvios } from './lib/imagen.ts';
import { mensajeEncuesta, votoEncuesta } from './lib/encuesta.ts';
import { handler, cargarComandos } from './handler.ts';
import { banner, log, caja, logMensaje } from './lib/consola.ts';
import { ajustesDe } from './lib/grupos.ts';

const CARPETA_SESION = path.join(path.dirname(fileURLToPath(import.meta.url)), 'sesion');

const methodCodeQR = process.argv.includes('--qr');
const methodCode = process.argv.includes('--code');

let qrYaSalio = false;
let codigoPedidoEnConexion = false;
let intentosCodigo = 0;

const preguntar = (texto: string): Promise<string> => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    return new Promise((resolve) => rl.question(texto, (r) => { rl.close(); resolve(String(r || '').trim()); }));
};

const soloCodigo = (codigo: any): string =>
    String(codigo || '').toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 8);

const codigoEnCajas = (code: string): string => {
    const chars = code.replace(/[^0-9A-Za-z]/g, '').split('');
    const grupos = [chars.slice(0, 4), chars.slice(4)].filter((g) => g.length);
    const linea = '+---'.repeat(4) + '+';
    const filas: string[] = [linea];
    for (const grupo of grupos) {
        filas.push(grupo.map((c) => `| ${c} `).join('') + '|');
        filas.push(linea);
    }
    return '\n' + filas.map((f) => '   ' + f).join('\n');
};

const numeroUtil = (numero: string): string => {
    const n = String(numero || '').replace(/\D/g, '');
    return n.length >= 8 && n.length <= 13 ? n : '';
};

const limpiarSesion = () => {
    try { fs.rmSync(CARPETA_SESION, { recursive: true, force: true }); } catch {}
};

const socketListo = (sock: any): boolean => {
    const ws = sock?.ws;
    if (ws?.isOpen === true || ws?.readyState === 1 || ws?.socket?.readyState === 1) return true;
    return qrYaSalio;
};

const esperarSocketListo = async (sock: any, ms = 20000): Promise<boolean> => {
    const fin = Date.now() + ms;
    while (Date.now() < fin) {
        if (socketListo(sock)) return true;
        await new Promise((r) => setTimeout(r, 80));
    }
    return socketListo(sock);
};

async function pedirCodigo(sock: any, numero: string): Promise<void> {
    try {
        const num = numeroUtil(numero);
        if (!num) throw new Error('numero invalido');
        if (!(await esperarSocketListo(sock, 20000))) throw new Error('socket no abrio');

        const codigo = soloCodigo(await sock.requestPairingCode(num));
        if (codigo.length !== 8) throw new Error(`codigo raro (${codigo || 'vacio'})`);

        intentosCodigo = 0;
        console.log(chalk.bold.cyan(`\n${codigoEnCajas(codigo)}`));
        caja('VINCULACION', [['numero', '+' + num], ['codigo', codigo]]);
    } catch (err: any) {
        intentosCodigo += 1;
        const espera = Math.min(120_000, 5_000 * 2 ** (intentosCodigo - 1));
        const motivo = String(err?.output?.payload?.message || err?.message || err).slice(0, 90);
        log.error('codigo fallo: ' + motivo);
        log.warn(`reintento ${intentosCodigo} en ${Math.round(espera / 1000)} s`);
        limpiarSesion();
        setTimeout(() => iniciar().catch(console.error), espera);
    }
}

let numeroVinculacion = numeroUtil(process.env.SARA_NUMERO || '');
let usarCodigo = false;
let esQR = false;
const cacheMensajes = new Map<string, string>();
const registroFlood = new Map<string, { n: number; t: number }>();
let socketActivo: any = null;
let contextoAuth: any = null;
let reintentoActivo = false;

export const reiniciarEnCaliente = async (): Promise<boolean> => {
    const sock = socketActivo;
    if (!sock) return false;
    try {
        socketActivo = null;
        reintentoActivo = true;
        try { (sock as any).ev?.removeAllListeners?.('connection.update'); } catch {}
        try { (sock as any).ev?.removeAllListeners?.('messages.upsert'); } catch {}
        try { await sock.end(undefined); } catch {}
        try { (sock as any).ws?.close?.(); } catch {}
        const total = await cargarComandos();
        log.ok(`reinicio en caliente · ${total} comando(s)`);
        await abrirSocket();
        return true;
    } catch (e: any) {
        log.error('reinicio: ' + String(e?.message || e));
        return false;
    }
};

async function iniciar(): Promise<void> {
    console.log(banner(config.botName, config.footer));
    const total = await cargarComandos();
    log.ok(`${total} comando(s) cargados`);

    let { state, saveCreds } = await useMultiFileAuthState(CARPETA_SESION);

    if (!state.creds.registered) {
        let opcion = '';
        if (methodCodeQR) opcion = '1';
        else if (methodCode) opcion = '2';
        else if (numeroVinculacion) opcion = '2';
        else {
            const linea = '⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ 》';
            opcion = await preguntar(
                `╭${linea}\n` +
                `┊ ${chalk.bold.cyan(' METODO DE VINCULACION ')}\n` +
                `┊ ${chalk.bold.white('⇢ Opcion 1:')} ${chalk.cyan('Codigo QR.')}\n` +
                `┊ ${chalk.bold.white('⇢ Opcion 2:')} ${chalk.cyan('Codigo de 8 digitos.')}\n` +
                `╰${linea}\n${chalk.bold.white('---> ')}`
            );
        }

        usarCodigo = opcion === '2';
        esQR = opcion === '1';

        if (usarCodigo && !numeroVinculacion) {
            numeroVinculacion = numeroUtil(await preguntar(chalk.bold.white('numero: ')));
            if (!numeroVinculacion) {
                console.log(chalk.red('[SARA] numero invalido'));
                process.exit(1);
            }
        }

        limpiarSesion();
        fs.mkdirSync(CARPETA_SESION, { recursive: true });
        const recargado = await useMultiFileAuthState(CARPETA_SESION);
        state = recargado.state;
        saveCreds = recargado.saveCreds;
    }

    contextoAuth = { state, saveCreds };

    await abrirSocket();
}

async function abrirSocket(): Promise<void> {
    if (!contextoAuth) return;
    const { state, saveCreds } = contextoAuth;
    const { version } = await fetchLatestBaileysVersion();

    qrYaSalio = false;
    codigoPedidoEnConexion = false;

    const sock = makeWASocket({
        version,
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, P({ level: 'silent' }) as any)
        },
        logger: P({ level: 'silent' }) as any,
        printQRInTerminal: false,
        browser: Browsers.macOS('Safari'),
        markOnlineOnConnect: false,
        generateHighQualityLinkPreview: false,
        syncFullHistory: false,
        getMessage: async (key: any) => mensajeEncuesta(key)
    });

    socketActivo = sock;
    reforzarEnvios(sock);
    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('creds.update', () => {
        const me: any = (sock as any)?.authState?.creds?.me || {};
        if (me?.lid && me?.id) guardarLids({ [String(me.lid)]: String(me.id) });
    });

    sock.ev.on('connection.update', async (u: any) => {
        const { connection, lastDisconnect, qr } = u;

        if (qr) qrYaSalio = true;

        if (qr && usarCodigo && !state.creds.registered && !codigoPedidoEnConexion) {
            codigoPedidoEnConexion = true;
            pedirCodigo(sock, numeroVinculacion).catch(() => null);
        }

        if (qr && esQR) {
            try {
                const qrTerminal = await qrcode.toString(qr, { type: 'terminal', small: true });
                log.info('escanea el QR:');
                console.log(qrTerminal);
            } catch (err) {
                log.error('qr: ' + String(err));
                console.log(qr);
            }
        }

        if (connection === 'open') {
            reintentoActivo = false;
            try {
                const aviso = path.join(process.cwd(), 'restart-pendiente.json');
                if (fs.existsSync(aviso)) {
                    const { chat } = JSON.parse(fs.readFileSync(aviso, 'utf8'));
                    fs.unlinkSync(aviso);
                    if (chat) sock.sendMessage(chat, { text: '╭───── ⋆ ✦ ⋆ ─────╮\n     REINICIO COMPLETO\n╰───── ⋆ ✦ ⋆ ─────╯' }).catch(() => null);
                }
            } catch {}
            caja(config.botName, [['estado', 'conectado'], ['prefijo', config.prefix], ['modo', config.selfReply ? 'responde a si mismo' : 'solo otros']]);
        }

        if (connection === 'close') {
            if (reintentoActivo && socketActivo !== sock) return;
            const codigo = (lastDisconnect?.error as any)?.output?.statusCode;
            if (codigo === DisconnectReason.loggedOut) {
                log.error('sesion cerrada');
                process.exit(1);
            }
            log.warn(`reconectando (${codigo ?? '-'})`);
            setTimeout(() => abrirSocket().catch(console.error), 3000);
        }
    });

    sock.ev.on('groups.update', async (updates: any[]) => {
        for (const u of updates || []) {
            if (u?.subject) log.info(`grupo: ${u.subject}`);
        }
    });

    sock.ev.on('group-participants.update', async (ev: any) => {
        try {
            const { id, participants, action } = ev || {};
            if (!id || !participants?.length) return;
            const db = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'database', 'grupos.json'), 'utf8') || '{}');
            const cfg = db?.[id] || {};
            if (action === 'add' && !cfg.welcome) return;
            if (action === 'remove' && !cfg.bye) return;
            const meta = await sock.groupMetadata(id).catch(() => null);
            const grupo = meta?.subject || 'el grupo';
            for (const p of participants) {
                const jid = typeof p === 'string' ? p : p?.id;
                if (!jid) continue;
                const num = `@${String(jid).split('@')[0]}`;
                const texto = action === 'add'
                    ? `✦ Bienvenido/a ${num} a *${grupo}*`
                    : `✦ Adiós ${num}, se fue de *${grupo}*`;
                await sock.sendMessage(id, { text: texto, mentions: [jid] }).catch(() => null);
            }
        } catch {}
    });

    sock.ev.on('messages.upsert', async ({ messages, type }: any) => {
        if (type !== 'notify') return;
        for (const msg of messages || []) {
            if (!msg?.message) continue;
            if (socketActivo !== sock && socketActivo) continue;
            try {
                const chat = msg?.key?.remoteJid || '';
                if (chat.endsWith('@g.us') && !msg?.key?.fromMe) {
                    const m = msg.message || {};
                    const texto = String(m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || m.videoMessage?.caption || '');
                    const cfg = ajustesDe(chat);
                    if (cfg.bot === false) continue;

                    if (m.protocolMessage?.type === 0 && m.protocolMessage?.key && cfg.antidelete) {
                        const previo = cacheMensajes.get(m.protocolMessage.key.id);
                        const autor = String(msg?.key?.participant || m.protocolMessage.key.participant || '').split('@')[0].split(':')[0];
                        if (previo) {
                            await sock.sendMessage(chat, {
                                text: `🗑️ *Mensaje borrado*\n> ${'@' + autor}\n> _${String(previo).slice(0, 300)}_`,
                                mentions: [String(msg?.key?.participant || m.protocolMessage.key.participant || '') + '@s.whatsapp.net']
                            }).catch(() => null);
                        }
                        continue;
                    }

                    if (cfg.antitoxic && /\b(puta|puto|mierda|pendej\w*|conch\w*|cabr\w*n|idiota|imbecil|imbécil|maric\w*|zorra|culer\w*|verga|carajo|hijueputa)\b/i.test(texto)) {
                        const meta = await sock.groupMetadata(chat).catch(() => null);
                        const autor = msg?.key?.participant;
                        const esAdmin = (meta?.participants || []).some((p: any) => String(p.id).split('@')[0] === String(autor || '').split('@')[0] && p.admin);
                        const botAdmin = (meta?.participants || []).some((p: any) => String(p.id).split('@')[0] === String(sock?.user?.id || '').split(':')[0].split('@')[0] && p.admin);
                        if (!esAdmin && botAdmin) {
                            await sock.sendMessage(chat, { text: '⛔ Lenguaje no permitido.', mentions: [autor] }).catch(() => null);
                            await sock.sendMessage(chat, { delete: msg.key }).catch(() => null);
                            continue;
                        }
                    }

                    const rl = registroFlood.get(`${chat}:${msg?.key?.participant}`) || { n: 0, t: 0 };
                    const ahora = Date.now();
                    if (ahora - rl.t < 3000) rl.n += 1; else { rl.n = 1; rl.t = ahora; }
                    registroFlood.set(`${chat}:${msg?.key?.participant}`, rl);
                    if (cfg.antispam && rl.n > 5) {
                        await sock.sendMessage(chat, { delete: msg.key }).catch(() => null);
                        if (rl.n === 6) await sock.sendMessage(chat, { text: `⛔ Suelta el flood ${'@' + String(msg?.key?.participant || '').split('@')[0]}`, mentions: [msg?.key?.participant] }).catch(() => null);
                        continue;
                    }

                    if (texto) {
                        cacheMensajes.set(msg?.key?.id || '', texto);
                        if (cacheMensajes.size > 500) cacheMensajes.delete(cacheMensajes.keys().next().value as string);
                    }

                    if (/chat\.whatsapp\.com|wa\.me\//i.test(texto)) {
                        const db = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'database', 'grupos.json'), 'utf8') || '{}');
                        if (db?.[chat]?.antilink) {
                            const meta = await sock.groupMetadata(chat).catch(() => null);
                            const autor = msg?.key?.participant;
                            const esAdmin = (meta?.participants || []).some((p: any) => String(p.id).split('@')[0] === String(autor || '').split('@')[0] && p.admin);
                            const botAdmin = (meta?.participants || []).some((p: any) => String(p.id).split('@')[0] === String(sock?.user?.id || '').split(':')[0].split('@')[0] && p.admin);
                            if (esAdmin || !botAdmin) continue;
                            await sock.sendMessage(chat, { text: `⛔ Enlace eliminado (${'@' + String(autor).split('@')[0]})`, mentions: [autor] }).catch(() => null);
                            await sock.sendMessage(chat, { delete: msg.key }).catch(() => null);
                            continue;
                        }
                    }
                }
            } catch {}
            const salida = await handler(sock, msg);
            logMensaje(msg, salida);
        }
    });

    sock.ev.on('messages.update', async (updates: any[]) => {
        for (const u of updates || []) {
            try {
                const voto = votoEncuesta(u, String(sock?.user?.id || ''));
                if (!voto) continue;
                const fake = {
                    key: { remoteJid: voto.chat, participant: voto.voter, fromMe: false, id: 'poll-' + Date.now() },
                    pushName: voto.pushName || 'usuario',
                    message: { conversation: voto.comando }
                };
                await handler(sock, fake);
            } catch (e: any) {
                log.error('encuesta: ' + String(e?.message || e).slice(0, 160));
            }
        }
    });
}

process.on('unhandledRejection', (e: any) => {
    log.error(String(String(e?.message || e).slice(0, 200)));
});

iniciar().catch((e) => {
    log.error(String(e));
    process.exit(1);
});
