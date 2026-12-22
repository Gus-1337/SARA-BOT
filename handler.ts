/**
 * SARA-BOT — Handler
 * Recibe cada mensaje, lee el comando y lo ejecuta.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.ts';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const CARPETA_COMANDOS = path.join(RAIZ, 'commands');

export interface Comando {
    command: string | string[];
    description?: string;
    category?: string;
    group?: boolean;
    run: (ctx: Contexto) => Promise<any> | any;
}

export interface Contexto {
    sock: any;
    msg: any;
    chat: string;
    sender: string;
    args: string[];
    text: string;
    usedPrefix: string;
    isGroup: boolean;
    isOwner: boolean;
    pushName: string;
    reply: (texto: string) => Promise<any>;
}

const comandos = new Map<string, Comando>();

/** Carga todos los archivos de commands/ (y subcarpetas) una sola vez. */
export async function cargarComandos(): Promise<number> {
    comandos.clear();
    if (!fs.existsSync(CARPETA_COMANDOS)) return 0;

    const archivos: string[] = [];
    const recorrer = (dir: string) => {
        for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
            const ruta = path.join(dir, entrada.name);
            if (entrada.isDirectory()) recorrer(ruta);
            else if (entrada.name.endsWith('.ts') || entrada.name.endsWith('.js')) archivos.push(ruta);
        }
    };
    recorrer(CARPETA_COMANDOS);

    for (const archivo of archivos) {
        try {
            const modulo = await import(`file://${archivo}`);
            const cmd: Comando = modulo.default || modulo;
            if (!cmd?.command || typeof cmd.run !== 'function') continue;
            const alias = Array.isArray(cmd.command) ? cmd.command : [cmd.command];
            for (const nombre of alias) comandos.set(String(nombre).toLowerCase(), cmd);
        } catch (e: any) {
            console.log(`[SARA] no pude cargar ${path.basename(archivo)}:`, String(e?.message || e).slice(0, 120));
        }
    }
    return comandos.size;
}

export const listaComandos = (): Comando[] => [...new Set(comandos.values())];

/** Devuelve el texto del mensaje (texto, imagen con pie, etc.) */
function textoDe(msg: any): string {
    const m = msg?.message || {};
    return String(
        m.conversation ||
        m.extendedTextMessage?.text ||
        m.imageMessage?.caption ||
        m.videoMessage?.caption ||
        ''
    ).trim();
}

/** Procesa un mensaje entrante. */
export async function handler(sock: any, msg: any): Promise<void> {
    try {
        const chat = msg?.key?.remoteJid || '';
        if (!chat) return;
        if (msg?.key?.fromMe && !config.selfReply) return;

        const text = textoDe(msg);
        if (!text) return;

        const prefijos = Array.isArray(config.prefix) ? config.prefix : [config.prefix];
        const usado = prefijos.find((p) => p && text.startsWith(p));
        if (!usado) return;

        const cuerpo = text.slice(usado.length).trim();
        const [nombreRaw, ...args] = cuerpo.split(/\s+/);
        const nombre = String(nombreRaw || '').toLowerCase();
        const cmd = comandos.get(nombre);
        if (!cmd) return;

        if (cmd.group && !chat.endsWith('@g.us')) {
            return sock.sendMessage(chat, { text: '「✦」 Este comando solo funciona en grupos.' }, { quoted: msg });
        }

        const sender = msg?.key?.participant || chat;
        const numero = String(sender).split('@')[0].split(':')[0].replace(/\D/g, '');
        const isOwner = (config.owner || []).some((n) => n.replace(/\D/g, '') === numero);

        const ctx: Contexto = {
            sock,
            msg,
            chat,
            sender,
            args,
            text: args.join(' '),
            usedPrefix: usado,
            isGroup: chat.endsWith('@g.us'),
            isOwner,
            pushName: String(msg?.pushName || 'Usuario'),
            reply: (t: string) => sock.sendMessage(chat, { text: t }, { quoted: msg })
        };

        await cmd.run(ctx);
    } catch (e: any) {
        console.log('[SARA] error en handler:', String(e?.message || e).slice(0, 200));
    }
}
