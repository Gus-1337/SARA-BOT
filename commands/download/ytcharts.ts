import { yt, caja } from '../../lib/ytapi.ts';

export default {
    command: ['ytcharts', 'ytchart', 'ytop'],
    description: 'Lo más escuchado en YouTube Music',
    category: 'download',
    run: async ({ sock, msg, chat }: any) => {
        try {
            const d = await yt('/api/music/charts');
            const sec = (d.sections || []).find((x: any) => (x.items || []).length) || {};
            const pais = d.country || d.region || sec.title || 'PE';
            const lista = (sec.items || d.songs || d.results || []).slice(0, 10);
            if (!lista.length) return sock.sendMessage(chat, { text: caja('CHARTS', ['› sin datos']) }, { quoted: msg });
            const lineas = lista.map((v: any, i: number) => {
                const id = v.videoId || v.id;
                return `${i + 1}. ${v.title} — ${v.artists?.map((a: any) => a.name).join(', ') || v.artist?.name || v.subtitle || '—'}\n     ${v.url || 'https://youtu.be/' + id}`;
            });
            return sock.sendMessage(chat, { text: caja('CHARTS · ' + String(pais).toUpperCase(), lineas) }, { quoted: msg });
        } catch (e: any) {
            return sock.sendMessage(chat, { text: caja('NO PUDE', [`› ${e?.message}`]) }, { quoted: msg });
        }
    }
};
