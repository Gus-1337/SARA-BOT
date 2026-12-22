import { yt, caja } from '../../lib/ytapi.ts';

export default {
    command: ['yttrending', 'ytt', 'tendencias'],
    description: 'Videos en tendencia de YouTube',
    category: 'download',
    run: async ({ sock, msg, chat, args }: any) => {
        const pais = String((args || []).join(' ') || 'PE').toUpperCase().slice(0, 2);
        try {
            const d = await yt('/api/trending', { region: pais });
            const lista = (d.videos || d.results || []).slice(0, 8);
            if (!lista.length) return sock.sendMessage(chat, { text: caja('TENDENCIAS', ['› nada por ahora']) }, { quoted: msg });
            const lineas = lista.map((v: any, i: number) =>
                `${i + 1}. ${v.title}\n     ${v.author?.name || v.channel?.name || '—'} · ${v.views || '—'}\n     https://youtu.be/${v.videoId || v.id}`);
            const t = lista[0].thumbnail;
            return sock.sendMessage(chat, {
                ...(t ? { image: { url: t } } : {}),
                caption: caja('TENDENCIAS · ' + pais, lineas)
            }, { quoted: msg });
        } catch (e: any) {
            return sock.sendMessage(chat, { text: caja('NO PUDE', [`› ${e?.message}`]) }, { quoted: msg });
        }
    }
};
