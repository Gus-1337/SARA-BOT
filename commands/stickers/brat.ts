import { sticker, esEstilo, ESTILOS, ETIQUETA, botonesEstilo, type Estilo } from '../../lib/brat.ts';
import { config } from '../../config.ts';
import { leerMeta } from '../../lib/meta.ts';

export default {
    command: ['brat', 'bratv'],
    description: 'Stickers estilo brat: imagen, video, chica y texto animado',
    category: 'stickers',
    run: async (ctx: any) => {
        const { sock, msg, chat, args, usedPrefix, sender, reply } = ctx;
        const p = usedPrefix || config.prefix;
        const comando = String(ctx.comando || '').toLowerCase();
        const partes = (args || []).map((a: string) => String(a));
        let estilo: Estilo | null = null;
        if (partes.length && esEstilo(partes[0])) estilo = partes.shift().toLowerCase() as Estilo;
        if (!estilo && comando === 'bratv') estilo = 'video';

        const texto = partes.join(' ').trim();
        if (!texto) {
            return reply(`《✧》 Escribe el texto. Ej: ${p}brat hola`);
        }

        if (!estilo) {
            const botones = botonesEstilo(texto, p);
            const cuerpo = `✦ BRAT · ${texto.slice(0, 60)}\n> elige el tipo abajo`;
            try {
                return await sock.sendMessage(chat, { text: cuerpo, interactiveButtons: botones }, { quoted: msg });
            } catch {
                return reply(`${cuerpo}\n\n` + ESTILOS.map((e) => `▸ ${ETIQUETA[e]} → ${p}brat ${e} ${texto.slice(0, 40)}`).join('\n'));
            }
        }

        try {
            await sock.sendMessage(chat, { react: { text: estilo === 'chica' ? '🎀' : estilo === 'attp' ? '✨' : '🎨', key: msg.key } }).catch(() => null);
            const meta = leerMeta(sender);
            const pack = meta.pack || config.botName;
            const autor = meta.author || String(msg?.pushName || config.devName);

            const webp = await sticker(texto, estilo, pack, autor);
            await sock.sendMessage(chat, { sticker: webp }, { quoted: msg });
            await sock.sendMessage(chat, { react: { text: '✅', key: msg.key } }).catch(() => null);

            if (estilo === 'img' || estilo === 'chica') {
                const otros = botonesEstilo(texto, p).filter((b) => !String(b.buttonParamsJson).includes(`brat ${estilo} `));
                await sock.sendMessage(chat, { text: '✦ OTRO TIPO\n> mismo texto, otro estilo', interactiveButtons: otros }, { quoted: msg }).catch(() => null);
            }
        } catch (e: any) {
            await sock.sendMessage(chat, { react: { text: '❌', key: msg.key } }).catch(() => null);
            return reply(`❌ No salió el sticker. ${String(e?.message || '').slice(0, 80)}`);
        }
    }
};
