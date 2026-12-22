import { yt, idDe, caja, abre } from '../../lib/ytapi.ts';

export default {
    command: ['ytinfo', 'ytinfo2', 'infoyt'],
    description: 'Información de un video de YouTube',
    category: 'download',
    run: async ({ sock, msg, chat, args }: any) => {
        const q = String((args || []).join(' ') || '').trim();
        const id = idDe(q) || (q ? (/^[\w-]{11}$/.test(q) ? q : null) : null);
        if (!id) return sock.sendMessage(chat, { text: caja('YT INFO', ['Uso › .ytinfo <link>']) }, { quoted: msg });
        try {
            const d = await yt('/api/video', { id });
            const v = d.video || {};
            const lineas = [
                String(v.title || 'video').toUpperCase(),
                `canal      ${v?.channel?.name || v?.author || '—'}`,
                `vistas     ${v.views || abre(Number(v.viewCount || 0))}`,
                `likes      ${v.likes ? abre(Number(v.likes)) : '—'}`,
                `publicado  ${v.published || '—'}`,
                `url        https://youtu.be/${id}`
            ];
            const thumb = v?.thumbnails?.maxres || v?.thumbnails?.high || v?.thumbnail;
            return sock.sendMessage(chat, {
                ...(thumb ? { image: { url: thumb } } : {}),
                caption: caja('YT INFO', lineas)
            }, { quoted: msg });
        } catch (e: any) {
            return sock.sendMessage(chat, { text: caja('NO PUDE', [`› ${e?.message}`]) }, { quoted: msg });
        }
    }
};
