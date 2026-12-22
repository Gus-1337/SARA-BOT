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
        console.log(chalk.white(`   +${num}: `) + chalk.bold.green(codigo));
    } catch (err: any) {
        intentosCodigo += 1;
        const espera = Math.min(120_000, 5_000 * 2 ** (intentosCodigo - 1));
        const motivo = String(err?.output?.payload?.message || err?.message || err).slice(0, 90);
        console.log(chalk.red('[SARA] falla al generar el código:'), motivo);
        console.log(chalk.yellow(`[SARA] reintento ${intentosCodigo} en ${Math.round(espera / 1000)} s`));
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
                console.log(chalk.bold.cyan('\n[ QR ]\n'));
                console.log(qrTerminal);
            } catch (err) {
                console.log(chalk.red('[SARA] qr error:'), err);
                console.log(qr);
            }
        }

        if (connection === 'open') {
            console.log(chalk.bold.cyan(`\n✿ ${config.botName} conectado ✰\n`));
        }

        if (connection === 'close') {
            const codigo = (lastDisconnect?.error as any)?.output?.statusCode;
            if (codigo === DisconnectReason.loggedOut) {
                console.log(chalk.red('[SARA] sesión cerrada'));
                process.exit(1);
            }
            console.log(chalk.yellow(`[SARA] reconectando (${codigo ?? '-'})`));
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
    console.log(chalk.red('[SARA]'), String(e?.message || e).slice(0, 200));
});

iniciar().catch((e) => {
    console.error(chalk.red('[SARA]'), e);
    process.exit(1);
});
