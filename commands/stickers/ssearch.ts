import { webpDeBuffer, conExif } from '../../lib/sticker.ts';
import { config } from '../../config.ts';

const STELLAR = 'https://api.stellarwa.xyz';
const STELLAR_KEY = 'proyectsV2';

const buscar = async (query: string): Promise<any[]> => {
    try {
        const res = await fetch(`${STELLAR}/stickerly/search?query=${encodeURIComponent(query)}&key=${STELLAR_KEY}`, { signal: AbortSignal.timeout(20000) });
        const data: any = await res.json();
        return (Array.isArray(data?.resultados) ? data.resultados : []).map((p: any) => ({
            ...p,
            preview: p.preview || p.thumbnailUrl,
            stickerCount: p.stickerCount ?? p.sticker_count
        }));
    } catch {
        return [];
    }
};

const bajar = async (url: string): Promise<Buffer> => {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) throw new Error(`http ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
};

export default {
    command: ['ssearch', 'stickerly', 'stickers'],
    description: 'Busca stickers en Sticker.ly',
    category: 'stickers',
    run: async ({ args, reply, sock, msg, chat, pushName, usedPrefix }: any) => {
        const query = String((args || []).join(' ') || '').trim();
        if (!query) return reply(`《✧》 Usa: ${usedPrefix}ssearch <texto>`);

        await sock.sendMessage(chat, { react: { text: '⏳', key: msg.key } }).catch(() => null);

        const resultados = (await buscar(query)).filter((p) => p.preview);
        if (!resultados.length) {
            await sock.sendMessage(chat, { react: { text: '❌', key: msg.key } }).catch(() => null);
            return reply(`⚠️ No hay stickers para *${query}*.`);
        }

        const pack = resultados[Math.floor(Math.random() * Math.min(5, resultados.length))];
        try {
            const buffer = await bajar(pack.preview);
            const nombrePack = String(pack.name || 'STICKERLY').trim().slice(0, 30);
            const autor = String(pushName || config.devName);
            let webp = await webpDeBuffer(buffer, Boolean(pack.isAnimated), nombrePack, autor);
            webp = conExif(webp, nombrePack, autor, ['🤩', '🎉']);
            await sock.sendMessage(chat, { sticker: webp }, { quoted: msg });
            await sock.sendMessage(chat, { react: { text: '✅', key: msg.key } }).catch(() => null);
            const total = Number(pack.stickerCount || 0);
            return reply(`✦ *${String(pack.name || 'pack').trim()}*\n> ${total} stickers en el pack\n> ${pack.url || ''}`);
        } catch (e: any) {
            await sock.sendMessage(chat, { react: { text: '❌', key: msg.key } }).catch(() => null);
            return reply(`❌ No pude bajar el sticker. ${String(e?.message || '').slice(0, 80)}`);
        }
    }
};
