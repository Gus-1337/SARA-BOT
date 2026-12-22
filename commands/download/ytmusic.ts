import { yt, caja } from '../../lib/ytapi.ts';

export default {
    command: ['ytmusic', 'ytm', 'musicsearch'],
    description: 'Busca música en YouTube Music',
    category: 'download',
    run: async ({ sock, msg, chat, args, usedPrefix }: any) => {
        const p = usedPrefix || '.';
        const q = String((args || []).join(' ') || '').trim();
        if (!q) return sock.sendMessage(chat, { text: caja('YT MUSIC', [`Uso › ${p}ytmusic <canción o artista>`]) }, { quoted: msg });
        try {
            const d = await yt('/api/music/search', { q, filter: 'songs' });
            const lista = (d.results || d.songs || []).slice(0, 8);
            if (!lista.length) return sock.sendMessage(chat, { text: caja('YT MUSIC', ['› no encontré nada']) }, { quoted: msg });
            const lineas = lista.map((v: any, i: number) => {
                const id = v.videoId || v.id;
                return `${i + 1}. ${v.title}\n     ${v.artist?.name || v.author || v.artists?.map((a: any) => a.name).join(', ') || '—'} · ${v.duration || '—'}\n     https://youtu.be/${id}`;
            });
            return sock.sendMessage(chat, {
                image: { url: lista[0].thumbnail || `https://i.ytimg.com/vi/${lista[0].videoId || lista[0].id}/hqdefault.jpg` },
                caption: caja('YT MUSIC · ' + q.toUpperCase().slice(0, 20), lineas)
            }, { quoted: msg });
        } catch (e: any) {
            return sock.sendMessage(chat, { text: caja('NO PUDE', [`› ${e?.message}`]) }, { quoted: msg });
        }
    }
};
