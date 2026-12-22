import { yt, caja } from '../../lib/ytapi.ts';

export default {
    command: ['ytlyrics', 'letrayt'],
    description: 'Letra de una canción',
    category: 'download',
    run: async ({ sock, msg, chat, args, usedPrefix }: any) => {
        const p = usedPrefix || '.';
        const q = String((args || []).join(' ') || '').trim();
        if (!q) return sock.sendMessage(chat, { text: caja('LETRA', [`Uso › ${p}ytlyrics <artista - canción>`]) }, { quoted: msg });
        const partes = q.split('-');
        if (partes.length < 2) return sock.sendMessage(chat, { text: caja('LETRA', ['Uso › .ytlyrics <artista - canción>']) }, { quoted: msg });
        const artist = partes[0].trim();
        const title = partes.slice(1).join('-').trim();
        try {
            const d = await yt('/api/music/lyrics', { artist, title });
            const obj = typeof d.lyrics === 'object' && d.lyrics ? d.lyrics : d;
            const letra = String(obj?.plainLyrics || obj?.lyrics || '').trim();
            if (!letra) throw new Error('sin letra');
            return sock.sendMessage(chat, { text: caja(`${artist} - ${title}`.toUpperCase().slice(0, 30), letra.split('\n').slice(0, 30)) }, { quoted: msg });
        } catch (e: any) {
            return sock.sendMessage(chat, { text: caja('NO PUDE', [`› ${e?.message}`]) }, { quoted: msg });
        }
    }
};
