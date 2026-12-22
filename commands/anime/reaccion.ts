import { bajarReaccion, objetivoDe, fraseDe, nombreBonito } from '../../lib/reacciones.ts';

export default {
    command: ['hug', 'abrazo', 'kiss', 'beso', 'kisscheek', 'pat', 'mimos', 'cuddle', 'acurrucar', 'slap', 'cachetada',
        'punch', 'golpe', 'bite', 'morder', 'lick', 'lamer', 'wave', 'saludar', 'wink', 'guino', 'smile', 'sonreir',
        'happy', 'feliz', 'laugh', 'reir', 'cry', 'llorar', 'sad', 'triste', 'angry', 'enojado', 'blush', 'sonrojarse',
        'shy', 'timido', 'pout', 'puchero', 'bleh', 'bonk', 'coscorron', 'boop', 'highfive', 'chocala', 'handhold',
        'tomarmanos', 'tickle', 'cosquillas', 'poke', 'tocar', 'snuggle', 'blowkiss', 'besoaire', 'dance', 'bailar',
        'sleep', 'dormir', 'eat', 'comer', 'coffee', 'cafe', 'think', 'pensar', 'stare', 'mirar', 'run', 'correr',
        'jump', 'saltar', 'scared', 'asustado', 'smug', 'nope', 'no', 'push', 'empujar', 'kill', 'matar', 'sing', 'cantar',
        'gaming', 'jugar', 'draw', 'dibujar', 'call', 'llamar', 'cook', 'cocinar', 'study', 'estudiar', 'celebrate',
        'celebrar', 'salute', 'bow', 'reverencia', 'pose', 'flex', 'scold', 'regañar', 'tease', 'molestar', 'jealous',
        'celoso', 'apologize', 'disculpa', 'picnic', 'pillowfight', 'fistbump', 'puno', 'piggyback', 'caballito',
        'sharefood', 'compartir', 'protect', 'proteger', 'peek', 'asomarse', 'comfort', 'consolar', 'curious', 'curioso',
        'sniff', 'oler', 'trip', 'tropezar', 'sneeze', 'estornudar', 'sick', 'enfermo', 'scrub', 'fregar', 'psycho',
        'lewd', 'yawn', 'bostezar', 'talk', 'hablar', 'spin', 'girar', 'tiptoe', 'whip', 'facepalm', 'kicked', 'patada',
        'dramatic', 'clap', 'aplaudir', 'drunk', 'borracho', 'cold', 'frio', 'heat', 'calor', 'scream', 'gritar',
        'bath', 'bano', 'cringe', 'love', 'amor', 'seduce', 'seducir', 'spit', 'escupir', 'step', 'pisar', 'walk',
        'caminar', 'bully'],
    description: 'Reacciones de anime (hug, kiss, pat, slap, blush…)',
    category: 'anime',
    run: async ({ sock, msg, chat, pushName, comando }: any) => {
        const inter = comando;
        const objetivoJid = objetivoDe(msg);
        const autor = String(pushName || 'alguien');
        const objetivo = objetivoJid ? '@' + String(objetivoJid).split('@')[0].split(':')[0] : null;

        await sock.sendMessage(chat, { react: { text: '⏳', key: msg.key } }).catch(() => null);
        try {
            const buffer = await bajarReaccion(inter);
            const frase = fraseDe(inter, autor, objetivo);
            await sock.sendMessage(chat, {
                video: buffer,
                gifPlayback: true,
                mimetype: 'video/mp4',
                caption: frase,
                ...(objetivoJid ? { mentions: [objetivoJid] } : {})
            }, { quoted: msg });
            await sock.sendMessage(chat, { react: { text: '✅', key: msg.key } }).catch(() => null);
        } catch (e: any) {
            await sock.sendMessage(chat, { react: { text: '❌', key: msg.key } }).catch(() => null);
            await sock.sendMessage(chat, {
                text: `⚠️ No pude con *${nombreBonito(inter)}*.\n> ${String(e?.message || e).slice(0, 100)}`
            }, { quoted: msg });
        }
    }
};
