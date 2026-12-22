import { yt, caja, abre } from '../../lib/ytapi.ts';

export default {
    command: ['ytsearch', 'yts', 'ytbuscar'],
    description: 'Busca videos en YouTube',
    category: 'download',
    run: async ({ sock, msg, chat, args, usedPrefix }: any) => {
        const p = usedPrefix || '.';
        const q = String((args || []).join(' ') || '').trim();
        if (!q) return sock.sendMessage(chat, { text: caja('YT SEARCH', [`Uso › ${p}ytsearch <texto>`]) }, { quoted: msg });
        try {
            const d = await yt('/api/search/video', { q, hl: 'es', gl: 'PE' });
            const vids = (d.results || []).filter((x: any) => x.videoId).slice(0, 8);
            if (!vids.length) return sock.sendMessage(chat, { text: caja('YT SEARCH', ['› no encontré nada']) }, { quoted: msg });
            const lineas = vids.map((v: any, i: number) =>
                `${i + 1}. ${v.title}\n     ${v.author?.name || '—'} · ${v.duration || '—'} · ${v.views || '—'}\n     https://youtu.be/${v.videoId}`);
            return sock.sendMessage(chat, {
                image: { url: vids[0].thumbnail },
                caption: caja('YT SEARCH · ' + q.toUpperCase().slice(0, 20), lineas)
            }, { quoted: msg });
        } catch (e: any) {
            return sock.sendMessage(chat, { text: caja('NO PUDE', [`› ${e?.message}`]) }, { quoted: msg });
        }
    }
};
