/**
 * SARA-BOT — Inicio
 * Conecta a WhatsApp, carga los comandos y escucha mensajes.
 */

import makeWASocket, {
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion,
    Browsers
} from '@whiskeysockets/baileys';
import P from 'pino';
import chalk from 'chalk';
import qrcode from 'qrcode';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.ts';
import { handler, cargarComandos } from './handler.ts';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const CARPETA_SESION = path.join(RAIZ, 'sesion');

async function iniciar(): Promise<void> {
    const total = await cargarComandos();
    console.log(chalk.green(`[SARA] ${total} comando(s) cargados`));

    const { state, saveCreds } = await useMultiFileAuthState(CARPETA_SESION);
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
        version,
        auth: state,
        logger: P({ level: 'silent' }),
        browser: Browsers.ubuntu('Chrome'),
        printQRInTerminal: false
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update: any) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
            console.log(chalk.cyan('\n[SARA] Escaneá este QR desde WhatsApp → Dispositivos vinculados:\n'));
            try {
                console.log(await qrcode.toString(qr, { type: 'terminal', small: true }));
            } catch {
                console.log(qr);
            }
        }

        if (connection === 'open') {
            console.log(chalk.green(`[SARA] ${config.botName} conectado ✅`));
        }

        if (connection === 'close') {
            const codigo = (lastDisconnect?.error as any)?.output?.statusCode;
            const cerrarSesion = codigo === DisconnectReason.loggedOut;
            console.log(chalk.yellow(`[SARA] conexión cerrada (${codigo ?? 'sin código'})`));
            if (cerrarSesion) {
                console.log(chalk.red('[SARA] sesión cerrada. Borrá la carpeta "sesion" y volvé a iniciar.'));
                process.exit(1);
            }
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
