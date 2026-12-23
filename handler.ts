import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.ts';
import { esOwnerExtra } from './lib/owners.ts';
import { resolverNumeros } from './lib/lid.ts';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const CARPETA_COMANDOS = path.join(RAIZ, 'commands');

export interface Comando {
    command: string | string[];
    description?: string;
    category?: string;
    group?: boolean;
    owner?: boolean;
    admin?: boolean;
    botAdmin?: boolean;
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
    isAdmin: boolean;
    botAdmin: boolean;
    participants: any[];
    pushName: string;
    comando: string;
    reply: (texto: string) => Promise<any>;
}

const comandos = new Map<string, Comando>();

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
            const modulo = await import(`file://${archivo}?update=${Date.now()}`);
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

function textoDe(msg: any): string {
    const m = msg?.message || {};
    if (m.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson) {
        try {
            const params = JSON.parse(m.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson);
            const id = params.id || params.selectedRowId || params.display_text || '';
            if (id) return String(id).trim();
        } catch {}
    }
    return String(
        m.conversation ||
        m.extendedTextMessage?.text ||
        m.imageMessage?.caption ||
        m.videoMessage?.caption ||
        m.templateButtonReplyMessage?.selectedId ||
        m.buttonsResponseMessage?.selectedButtonId ||
        m.listResponseMessage?.singleSelectReply?.selectedRowId ||
        ''
    ).trim();
}

export async function handler(sock: any, msg: any): Promise<string | null> {
    try {
        const chat = msg?.key?.remoteJid || '';
        if (!chat) return null;
        if (msg?.key?.fromMe && !config.selfReply) return null;

        const text = textoDe(msg);
        if (!text) return null;

        const prefijos = Array.isArray(config.prefix) ? config.prefix : [config.prefix];
        const usado = prefijos.find((p) => p && text.startsWith(p));
        if (!usado) return null;

        const cuerpo = text.slice(usado.length).trim();
        const [nombreRaw, ...args] = cuerpo.split(/\s+/);
        const nombre = String(nombreRaw || '').toLowerCase();
        const cmd = comandos.get(nombre);
        if (!cmd) {
            if (!nombre) return null;
            await sock.sendMessage(chat, { react: { text: '🥺', key: msg.key } }).catch(() => null);
            await sock.sendMessage(chat, {
                text: `₍ᐢ..ᐢ₎ El comando *${nombre}* no existe, para ver los comandos usa:\n> *${usado}menu*`
            }, { quoted: msg }).catch(() => null);
            return null;
        }

        if (cmd.group && !chat.endsWith('@g.us')) {
            return msg.reply ? msg.reply('ׅ ׄ ✿ Este comando solo se puede usar en grupos.') : sock.sendMessage(chat, { text: 'ׅ ׄ ✿ Este comando solo se puede usar en grupos.' }, { quoted: msg });
        }

        const sender = msg?.key?.participant || chat;
        const digitos = (n: any) => String(n || '').split('@')[0].split(':')[0].replace(/\D/g, '');
        const resueltos = await resolverNumeros(sock, msg, chat);
        const numeros = resueltos.numeros;
        const numero = numeros[0] || digitos(sender);
        const duenos = (config.owner || []).map((n) => digitos(n)).filter(Boolean);
        const esDueno = (x: string) => duenos.includes(digitos(x));
        const isOwner = esDueno(sender) || numeros.some((n) => esDueno(n) || esOwnerExtra(n));

        if ((cmd as any).owner && !isOwner) {
            await sock.sendMessage(chat, { text: 'ׅ ׄ ✿ Este comando solo puede ser utilizado por el dueño del bot.' }, { quoted: msg });
            return usado + nombre;
        }

        let isAdmin = false;
        let botAdmin = false;
        let participants: any[] = [];
        if (chat.endsWith('@g.us')) {
            try {
                const meta = await sock.groupMetadata(chat);
                participants = meta?.participants || [];
                const yo = String(sock?.user?.id || '').split(':')[0];
                const mismo = (a: any) => {
                    const x = String(a?.id || a || '').split('@')[0].split(':')[0].replace(/\D/g, '');
                    return x;
                };
                const mio = mismo(sender);
                const mioBot = mismo(yo);
                const esAdmin = (p: any) => p?.admin === 'admin' || p?.admin === 'superadmin';
                isAdmin = participants.some((p: any) => esAdmin(p) && mismo(p.id) === mio);
                botAdmin = participants.some((p: any) => esAdmin(p) && mismo(p.id) === mioBot);
            } catch {}
        }

        if ((cmd as any).admin && !isAdmin && !isOwner) {
            await sock.sendMessage(chat, { text: 'ׅ ׄ ✿ Necesitas ser administrador del grupo para usar este comando.' }, { quoted: msg });
            return usado + nombre;
        }
        if ((cmd as any).botAdmin && !botAdmin) {
            await sock.sendMessage(chat, { text: 'ׅ ׄ ✿ El bot necesita ser administrador del grupo para ejecutar este comando.' }, { quoted: msg });
            return usado + nombre;
        }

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
            isAdmin,
            botAdmin,
            participants,
            pushName: String(msg?.pushName || 'Usuario'),
            comando: nombre,
            reply: (t: string) => sock.sendMessage(chat, { text: t }, { quoted: msg })
        };

        const conReaccion = (cmd as any).category === 'download' && !(cmd as any).reaccion;
        const reaccionar = (emoji: string) => sock.sendMessage(chat, { react: { text: emoji, key: msg.key } }).catch(() => null);
        if (conReaccion) await reaccionar('⏳');
        try {
            await cmd.run(ctx);
            if (conReaccion) await reaccionar('✅');
        } catch (err) {
            if (conReaccion) await reaccionar('❌');
            throw err;
        }
        return usado + nombre;
    } catch (e: any) {
        console.log('[SARA] error en handler:', String(e?.message || e).slice(0, 200));
        return null;
    }
}
