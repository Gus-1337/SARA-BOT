import { cabecera } from '../../lib/grupos.ts';

export default {
    command: ['link', 'enlace'],
    description: 'Obtiene el link del grupo',
    category: 'admin',
    group: true,
    run: async ({ sock, chat, isAdmin, isOwner, botAdmin, reply }: any) => {
        if (!isAdmin && !isOwner) return reply('《✧》 Solo los admins pueden usar este comando.');
        if (!botAdmin) return reply('《✧》 Necesito ser admin para sacar el link.');
        try {
            const codigo = await sock.groupInviteCode(chat);
            return reply(`${cabecera('LINK DEL GRUPO')}\n\n  ▸ https://chat.whatsapp.com/${codigo}`);
        } catch {
            return reply('❌ No pude sacar el link.');
        }
    }
};
