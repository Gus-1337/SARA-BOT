import { leerMeta, borrarMeta } from '../../lib/meta.ts';

export default {
    command: ['delmeta'],
    description: 'Borra el pack y autor guardados',
    category: 'stickers',
    run: async ({ sender, reply }: any) => {
        const meta = leerMeta(sender);
        if (!meta.pack && !meta.author) return reply('⚠️ No tienes metadatos guardados.');
        borrarMeta(sender);
        return reply('✎ Metadatos borrados.');
    }
};
