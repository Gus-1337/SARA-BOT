import fs from 'node:fs';
import path from 'node:path';

const CARPETA = path.join(process.cwd(), 'database');
const ARCHIVO = path.join(CARPETA, 'grupos.json');

export interface Ajustes {
    welcome?: boolean;
    bye?: boolean;
    antilink?: boolean;
    antispam?: boolean;
    antitoxic?: boolean;
    antidelete?: boolean;
    bot?: boolean;
    mute?: boolean;
}

type DB = Record<string, Ajustes>;

export const leerAjustes = (): DB => {
    try {
        const d = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8'));
        return d && typeof d === 'object' ? d : {};
    } catch {
        return {};
    }
};

export const guardarAjustes = (db: DB) => {
    try {
        fs.mkdirSync(CARPETA, { recursive: true });
        fs.writeFileSync(ARCHIVO, JSON.stringify(db, null, 2));
    } catch {}
};

export const ajustesDe = (chat: string): Ajustes => leerAjustes()[chat] || {};

export const activar = (chat: string, clave: keyof Ajustes, valor: boolean): Ajustes => {
    const db = leerAjustes();
    db[chat] = { ...(db[chat] || {}), [clave]: valor };
    guardarAjustes(db);
    return db[chat];
};

export const esVerdad = (v: any): boolean =>
    ['on', '1', 'si', 'sí', 'true', 'activar', 'encender'].includes(String(v || '').toLowerCase());

export const esFalso = (v: any): boolean =>
    ['off', '0', 'no', 'false', 'desactivar', 'apagar'].includes(String(v || '').toLowerCase());

export const claveToggle = (clave: keyof Ajustes) => ({
    command: [] as string[],
    description: '',
    category: 'admin',
    group: true,
    run: async ({ chat, args, isAdmin, isOwner, reply, usedPrefix }: any) => {
        if (!isAdmin && !isOwner) return reply('《✧》 Solo los admins pueden usar este comando.');
        const modo = String((args || [])[0] || '').toLowerCase();
        const actual = ajustesDe(chat)[clave];
        if (!modo) {
            return reply(`《✧》 Estado: *${actual ? 'activado' : 'desactivado'}*\n> Usa ${usedPrefix}${clave} on|off`);
        }
        const valor = esVerdad(modo) ? true : esFalso(modo) ? false : null;
        if (valor === null) return reply('⚠️ Usa *on* o *off*.');
        activar(chat, clave, valor);
        return reply(`✅ ${clave} ${valor ? 'activado' : 'desactivado'}.`);
    }
});

export const ADMINS = [
    { clave: 'antidelete' as keyof Ajustes },
    { clave: 'antispam' as keyof Ajustes },
    { clave: 'antitoxic' as keyof Ajustes },
    { clave: 'bot' as keyof Ajustes }
];

export const nuevoComando = (datos: { command: string[]; description: string; run: any }) => ({
    category: 'admin',
    group: true,
    ...datos
});

export const nombreDe = (v: string): string => {
    const n = String(v || '').split('@')[0].split(':')[0].replace(/\D/g, '');
    return n ? '@' + n : '';
};

export const objetivoDe = (msg: any): string | null => {
    const ctx: any = (Object.values(msg?.message || {}).find((v: any) => v?.contextInfo) as any)?.contextInfo;
    return ctx?.participant || ctx?.mentionedJid?.[0] || null;
};

export const mencionar = (jid: string) => '[' + '@' + String(jid).split('@')[0].split(':')[0].replace(/\D/g, '') + ']';

export const formatearLista = (lista: [string, boolean][]): string =>
    lista.map(([n, on]) => `  ▸ ${n}: ${on ? '✓' : '✗'}`).join('\n');

export const cabecera = (titulo: string) =>
`╭─── ── ──────── ── ───╮
   ✦ ${titulo}
╰─── ── ──────── ── ───╯`;
