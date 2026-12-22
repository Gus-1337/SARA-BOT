import { objetivoDe, cabecera } from '../../lib/grupos.ts';

export default {
    command: ['delwarn', 'quitarwarn'],
    description: 'Quita una advertencia a alguien',
    category: 'admin',
    group: true,
    run: async ({ msg, chat, isAdmin, isOwner, reply }: any) => {
        if (!isAdmin && !isOwner) return reply('《✧》 Solo los admins pueden usar este comando.');
        const objetivo = objetivoDe(msg);
        if (!objetivo) return reply('《✧》 Responde a un mensaje o menciona a alguien.');
        const meta = (globalThis as any).__saraWarns ||= new Map<string, number>();
        const clave = `${chat}:${objetivo}`;
        const total = Math.max(0, (meta.get(clave) || 0) - 1);
        meta.set(clave, total);
        return reply(`${cabecera('ADVERTENCIAS')}\n\n  ▸ @${String(objetivo).split('@')[0].split(':')[0]} tiene ${total}/${3}`);
    }
};
