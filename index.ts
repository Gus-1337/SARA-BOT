/**
 * SARA-BOT — Inicio
 * Conecta a WhatsApp (Baileys de Andrés, la misma de AKAME-MD).
 * Al primer arranque pregunta cómo vincular: QR o código de 8 dígitos.
 */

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
import { handler, cargarComandos } from './handler.ts';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const CARPETA_SESION = path.join(RAIZ, 'sesion');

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
        if (!num) throw new Error('el número no tiene código de país (ej: 51999000000)');
        if (!(await esperarSocketListo(sock, 20000))) throw new Error('la conexión con WhatsApp no abrió');

        const codigo = soloCodigo(await sock.requestPairingCode(num));
        if (codigo.length !== 8) throw new Error(`WhatsApp devolvió un código raro (${codigo || 'vacío'})`);

        intentosCodigo = 0;
        console.log(chalk.bold.cyan(`\n${codigoEnCajas(codigo)}`));
        console.log(chalk.white(`   Código para +${num}: `) + chalk.bold.green(codigo));
        console.log(chalk.gray('   ▸ Escribelo en WhatsApp → Dispositivos vinculados → "Vincular con el número de teléfono".\n'));
    } catch (err: any) {
        intentosCodigo += 1;
        const espera = Math.min(120_000, 5_000 * 2 ** (intentosCodigo - 1));
        const motivo = String(err?.output?.payload?.message || err?.message || err).slice(0, 90);
        console.log(chalk.red('[SARA] falla al generar el código:'), motivo);
        console.log(chalk.yellow(
            '\n   ▸ Casi siempre es una de estas:\n' +
            '       1) Ese número todavía tiene un dispositivo vinculado\n' +
            '          (WhatsApp → Dispositivos vinculados → cerrá la sesión vieja).\n' +
            '       2) Se pidieron muchos códigos seguidos: WhatsApp bloquea un rato (10-15 min).\n' +
            '       3) Se cortó justo mientras vinculaba: volvé a intentar.\n' +
            `     Reintento ${intentosCodigo} en ${Math.round(espera / 1000)} s...\n`
        ));
        limpiarSesion();
        setTimeout(() => iniciar().catch(console.error), espera);
    }
}

let numeroVinculacion = numeroUtil(process.env.SARA_NUMERO || '');
let usarCodigo = false;
let esQR = false;

async function iniciar(): Promise<void> {
    await cargarComandos();

    let { state, saveCreds } = await useMultiFileAuthState(CARPETA_SESION);
    const { version } = await fetchLatestBaileysVersion();

    if (!state.creds.registered) {
        console.log(chalk.cyan(`
      ${config.botName}
      Powered by ${config.footer}
`));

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
            numeroVinculacion = numeroUtil(await preguntar(chalk.bold.white('Ingrese el número de WhatsApp (ej: +51999000000)\n---> ')));
            if (!numeroVinculacion) {
                console.log(chalk.red('[SARA] número inválido. Reiniciá y probá de nuevo.'));
                process.exit(1);
            }
        }

        limpiarSesion();
        fs.mkdirSync(CARPETA_SESION, { recursive: true });
        const recargado = await useMultiFileAuthState(CARPETA_SESION);
        state = recargado.state;
        saveCreds = recargado.saveCreds;
    }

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
        syncFullHistory: false
    });

    sock.ev.on('creds.update', saveCreds);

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
                console.log(chalk.bold.cyan('\n[ QR ] ESCANEA EL SIGUIENTE CÓDIGO QR:\n'));
                console.log(qrTerminal);
            } catch (err) {
                console.log(chalk.red('[SARA] no pude dibujar el QR:'), err);
                console.log(qr);
            }
        }

        if (connection === 'open') {
            console.log(chalk.bold.cyan(`\n✿ ${config.botName} conectado y listo ✰\n`));
        }

        if (connection === 'close') {
            const codigo = (lastDisconnect?.error as any)?.output?.statusCode;
            if (codigo === DisconnectReason.loggedOut) {
                console.log(chalk.red('[SARA] sesión cerrada. Borrá la carpeta "sesion" y volvé a iniciar.'));
                process.exit(1);
            }
            console.log(chalk.yellow(`[SARA] conexión cerrada (${codigo ?? 'sin código'}), reconectando...`));
            setTimeout(() => iniciar().catch(console.error), 3000);
        }
    });

    sock.ev.on('messages.upsert', async ({ messages, type }: any) => {
        if (type !== 'notify') return;
        for (const msg of messages || []) {
            if (!msg?.message) continue;
            await handler(sock, msg);
        }
    });
}

process.on('unhandledRejection', (e: any) => {
    console.log(chalk.red('[SARA] promesa rechazada:'), String(e?.message || e).slice(0, 200));
});

iniciar().catch((e) => {
    console.error(chalk.red('[SARA] no pude iniciar:'), e);
    process.exit(1);
});
