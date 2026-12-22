export default {
    command: ['kick', 'expulsar', 'ban'],
    description: 'Saca a alguien del grupo (responde o menciona)',
    category: 'admin',
    group: true,
    run: async ({ sock, msg, chat, isAdmin, botAdmin, isOwner, reply, usedPrefix }: any) => {
        if (!isAdmin && !isOwner) return reply('《✧》 Solo los admins pueden usar este comando.');
        if (!botAdmin) return reply('《✧》 Necesito ser admin para sacar a alguien.');
        const citado = msg?.message?.extendedTextMessage?.contextInfo;
        const objetivo = citado?.participant || (Object.values(msg?.message || {}).find((v: any) => v?.contextInfo) as any)?.contextInfo?.participant;
        if (!objetivo) return reply(`《✧》 Responde al mensaje de la persona o menciona a alguien.\n> Ej: ${usedPrefix}kick`);
        if (String(objetivo) === String(msg?.key?.participant)) return reply('⚠️ No puedes sacarte a ti mismo.');
        await sock.groupParticipantsUpdate(chat, [objetivo], 'remove');
        return sock.sendMessage(chat, { text: `✅ Saqué a @${String(objetivo).split('@')[0]}`, mentions: [objetivo] }, { quoted: msg });
    }
};
