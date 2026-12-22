import { leerMeta, guardarMeta } from '../../lib/meta.ts';
import { config } from '../../config.ts';

export default {
    command: ['setmeta'],
    description: 'Guarda el pack y autor por defecto de tus stickers',
    category: 'stickers',
    run: async ({ args, sender, reply, usedPrefix }: any) => {
        const q = String((args || []).join(' ') || '').trim();
        if (!q) {
            return reply(`《✧》 Formatos:\n▸ ${usedPrefix}setmeta Pack | Autor\n▸ ${usedPrefix}setmeta Pack\n▸ ${usedPrefix}setmeta | Autor`);
        }

        if (/^[|/\\•]/.test(q)) {
            const author = q.slice(1).trim();
            if (!author) return reply('⚠️ Escribe un autor.');
            guardarMeta(sender, { author });
            return reply(`✎ Autor guardado: ${author}`);
        }

        if (/[|/\\•]/.test(q)) {
            const [pack, author] = q.split(/[|/\\•]/).map((x) => x.trim());
            if (pack && author) {
                guardarMeta(sender, { pack, author });
                return reply(`✎ Pack: ${pack}\n✎ Autor: ${author}`);
            }
            if (pack) {
                guardarMeta(sender, { pack, author: '' });
                return reply(`✎ Pack guardado: ${pack}`);
            }
            guardarMeta(sender, { pack: '', author: author || '' });
            return reply(`✎ Autor guardado: ${author}`);
        }

        guardarMeta(sender, { pack: q, author: '' });
        return reply(`✎ Pack guardado: ${q}`);
    }
};
