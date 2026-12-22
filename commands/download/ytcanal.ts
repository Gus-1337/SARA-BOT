import { yt, caja, abre } from '../../lib/ytapi.ts';

export default {
    command: ['ytcanal', 'ytchannel', 'ytch'],
    description: 'Datos de un canal de YouTube',
    category: 'download',
    run: async ({ sock, msg, chat, args }: any) => {
        const q = String((args || []).join(' ') || '').trim();
        if (!q) return sock.sendMessage(chat, { text: caja('CANAL', ['Uso › .ytcanal <@handle o nombre>']) }, { quoted: msg });
        try {
            const d = await yt('/api/channel', { id: q });
            const c = d.channel || d;
            const lineas = [
                String(c.name || c.title || q),
                `handle     ${c.handle || '—'}`,
                `subs       ${c.subscribers || (c.subscriberCount ? abre(Number(c.subscriberCount)) : '—')}`,
                `videos     ${c.videos || c.videoCount || '—'}`,
                `url        ${c.url || '—'}`
            ];
            const foto = c.avatar || c.thumbnail || c?.thumbnails?.high;
            return sock.sendMessage(chat, {
                ...(foto ? { image: { url: foto } } : {}),
                caption: caja('CANAL', lineas)
            }, { quoted: msg });
        } catch (e: any) {
            return sock.sendMessage(chat, { text: caja('NO PUDE', [`› ${e?.message}`]) }, { quoted: msg });
        }
    }
};
