import { bajarReaccionMp4, objetivoDe, fraseDe } from '../../lib/reacciones.ts';

export default {
    command: ['pat', 'mimos', 'carino'],
    description: 'Acaricia la cabeza de alguien',
    category: 'anime',
    run: async ({ sock, msg, chat, pushName }: any) => {
        const autor = String(pushName || 'alguien');
        const objetivoJid = objetivoDe(msg);
        const objetivo = objetivoJid ? '@' + String(objetivoJid).split('@')[0].split(':')[0] : null;

        await sock.sendMessage(chat, { react: { text: '⏳', key: msg.key } }).catch(() => null);
        try {
            const buffer = await bajarReaccionMp4('pat');
            await sock.sendMessage(chat, {
                video: buffer,
                gifPlayback: true,
                mimetype: 'video/mp4',
                caption: fraseDe('pat', autor, objetivo),
                ...(objetivoJid ? { mentions: [objetivoJid] } : {})
            }, { quoted: msg });
            await sock.sendMessage(chat, { react: { text: '✅', key: msg.key } }).catch(() => null);
        } catch (e: any) {
            await sock.sendMessage(chat, { react: { text: '❌', key: msg.key } }).catch(() => null);
            await sock.sendMessage(chat, {
                text: `⚠️ No pude con *pat*.\n> ${String(e?.message || e).slice(0, 90)}`
            }, { quoted: msg });
        }
    }
};
