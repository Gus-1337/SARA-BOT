import { webpDeBuffer } from '../../lib/sticker.ts';
import { leerMeta } from '../../lib/meta.ts';
import { config } from '../../config.ts';

const FECHAS = [
    '20201001', '20210218', '20210521', '20210831', '20211115', '20220110', '20220203', '20220406',
    '20220506', '20220815', '20220823', '20221101', '20221107', '20230118', '20230126', '20230127',
    '20230216', '20230221', '20230301', '20230405', '20230418', '20230421', '20230426', '20230803',
    '20230818', '20230821', '20231113', '20231128', '20240206', '20240214', '20240530', '20240610',
    '20240715', '20241021', '20241023', '20250130', '20250204', '20250430', '20250501', '20250519',
    '20250731', '20251029', '20260128', '20260202', '20260429'
];
const BASE = 'https://www.gstatic.com/android/keyboard/emojikitchen';

const codigo = (emoji: string): string | null => {
    const cps = [...emoji.replace(/\uFE0F/g, '')];
    if (cps.length !== 1) return null;
    return cps[0].codePointAt(0)!.toString(16);
};

const emojisDe = (texto: string): string[] => {
    const seg = new Intl.Segmenter('es', { granularity: 'grapheme' });
    return [...seg.segment(texto)].map((s) => s.segment).filter((g) => /\p{Extended_Pictographic}/u.test(g));
};

const bajar = async (url: string): Promise<Buffer> => {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error('no existe');
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 500) throw new Error('vacío');
    return buf;
};

const mezclar = async (a: string, b: string): Promise<Buffer | null> => {
    const ca = codigo(a), cb = codigo(b);
    if (!ca || !cb) return null;
    const urls = FECHAS.flatMap((f) => [`${BASE}/${f}/u${ca}/u${ca}_u${cb}.png`, `${BASE}/${f}/u${cb}/u${cb}_u${ca}.png`]);
    try {
        return await Promise.any(urls.map(bajar));
    } catch {
        return null;
    }
};

export default {
    command: ['emojimix', 'mezclaemoji'],
    description: 'Combina dos emojis en un sticker',
    category: 'stickers',
    run: async ({ args, reply, sock, msg, chat, sender, pushName }: any) => {
        const emojis = emojisDe(String((args || []).join(' ')));
        if (emojis.length !== 2) return reply('《✧》 Escribe dos emojis. Ej: .emojimix 😂🔥');
        const [a, b] = emojis;
        await sock.sendMessage(chat, { react: { text: '⏳', key: msg.key } }).catch(() => null);
        const png = await mezclar(a, b);
        if (!png) {
            await sock.sendMessage(chat, { react: { text: '❌', key: msg.key } }).catch(() => null);
            return reply(`⚠️ No existe la mezcla de ${a} + ${b}.`);
        }
        try {
            const meta = leerMeta(sender);
            const webp = await webpDeBuffer(png, false, meta.pack || 'EMOJIMIX', meta.author || String(pushName || config.devName));
            await sock.sendMessage(chat, { react: { text: '✅', key: msg.key } }).catch(() => null);
            return sock.sendMessage(chat, { sticker: webp }, { quoted: msg });
        } catch (e: any) {
            await sock.sendMessage(chat, { react: { text: '❌', key: msg.key } }).catch(() => null);
            return reply(`❌ No pude mezclar esos emojis. ${String(e?.message || '').slice(0, 80)}`);
        }
    }
};
