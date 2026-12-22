import { yt, caja } from '../../lib/ytapi.ts';

export default {
    command: ['ytcomments', 'ytcomentarios', 'ytcom'],
    description: 'Comentarios de un video de YouTube',
    category: 'download',
    run: async ({ sock, msg, chat, args }: any) => {
        const q = String((args || []).join(' ') || '').trim();
        const id = q.match(/^[\w-]{11}$/)?.[0] || q.match(/(?:v=|youtu\.be\/)([\w-]{11})/)?.[1];
        if (!id) return sock.sendMessage(chat, { text: caja('COMENTARIOS', ['Uso › .ytcomments <link>']) }, { quoted: msg });
        try {
            const d = await yt('/api/video/comments', { id });
            const lista = (d.comments || d.results || []).slice(0, 6);
            if (!lista.length) return sock.sendMessage(chat, { text: caja('COMENTARIOS', ['› sin comentarios']) }, { quoted: msg });
            const lineas = lista.map((c: any) => `${c.author?.name || c.author || '—'}: ${String(c.text || c.content || '').replace(/\s+/g, ' ').slice(0, 70)}`);
            return sock.sendMessage(chat, { text: caja('COMENTARIOS', lineas) }, { quoted: msg });
        } catch (e: any) {
            return sock.sendMessage(chat, { text: caja('NO PUDE', [`› ${e?.message}`]) }, { quoted: msg });
        }
    }
};
