import { cabecera } from '../../lib/grupos.ts';

export default {
    command: ['revoke', 'resetlink'],
    description: 'Restablece el link del grupo',
    category: 'admin',
    group: true,
    run: async ({ sock, chat, isAdmin, isOwner, botAdmin, reply }: any) => {
        if (!isAdmin && !isOwner) return reply('《✧》 Solo los admins pueden usar este comando.');
        if (!botAdmin) return reply('《✧》 Necesito ser admin para hacer eso.');
        try {
            const codigo = await sock.groupRevokeInvite(chat);
            return reply(`${cabecera('LINK NUEVO')}\n\n  ▸ https://chat.whatsapp.com/${codigo}`);
        } catch {
            return reply('❌ No pude restablecer el link.');
        }
    }
};
