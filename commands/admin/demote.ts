export default {
    command: ['demote', 'quitaradmin'],
    description: 'Quita el admin a alguien',
    category: 'admin',
    group: true,
    run: async ({ sock, msg, chat, isAdmin, botAdmin, isOwner, reply }: any) => {
        if (!isAdmin && !isOwner) return reply('《✧》 Solo los admins pueden usar este comando.');
        if (!botAdmin) return reply('《✧》 Necesito ser admin para hacer eso.');
        const ctx = (Object.values(msg?.message || {}).find((v: any) => v?.contextInfo) as any)?.contextInfo;
        const objetivo = ctx?.participant || ctx?.mentionedJid?.[0];
        if (!objetivo) return reply('《✧》 Responde a un mensaje o menciona a alguien.');
        await sock.groupParticipantsUpdate(chat, [objetivo], 'demote');
        return sock.sendMessage(chat, { text: `✅ Ya no es admin: @${String(objetivo).split('@')[0]}`, mentions: [objetivo] }, { quoted: msg });
    }
};
