import { yt, caja } from '../../lib/ytapi.ts';

export default {
    command: ['ytplaylist', 'ytlista'],
    description: 'Videos de una playlist de YouTube',
    category: 'download',
    run: async ({ sock, msg, chat, args }: any) => {
        const q = String((args || []).join(' ') || '').trim();
        const id = q.match(/[?&]list=([\w-]+)/)?.[1] || q.match(/^([\w-]{10,})$/) || q.match(/playlist\/([\w-]+)/);
        const pid = Array.isArray(id) ? id[1] : id;
        if (!pid) return sock.sendMessage(chat, { text: caja('PLAYLIST', ['Uso › .ytplaylist <link>']) }, { quoted: msg });
        try {
            const d = await yt('/api/playlist', { id: pid });
            const pl = d.playlist || d;
            const vids = (pl.videos || pl.items || []).slice(0, 10);
            const lineas = [
                String(pl.title || 'playlist'),
                `${vids.length} videos · ${pl.videoCount || vids.length}`,
                ...vids.map((v: any, i: number) => `${i + 1}. ${v.title?.slice(0, 45)}`)
            ];
            return sock.sendMessage(chat, { image: { url: pl.thumbnail }, caption: caja('PLAYLIST', lineas) }, { quoted: msg });
        } catch (e: any) {
            return sock.sendMessage(chat, { text: caja('NO PUDE', [`› ${e?.message}`]) }, { quoted: msg });
        }
    }
};
