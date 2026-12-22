const accion = (tipo: 'promote' | 'demote') => async ({ sock, msg, chat, isAdmin, botAdmin, isOwner, reply, usedPrefix }: any) => {
    if (!isAdmin && !isOwner) return reply('《✧》 Solo los admins pueden usar este comando.');
    if (!botAdmin) return reply('《✧》 Necesito ser admin para hacer eso.');
    const citado = (Object.values(msg?.message || {}).find((v: any) => v?.contextInfo) as any)?.contextInfo?.participant
        || msg?.message?.extendedTextMessage?.contextInfo?.participant;
    const mencion = (Object.values(msg?.message || {}).find((v: any) => v?.contextInfo) as any)?.contextInfo?.mentionedJid?.[0];
    const objetivo = citado || mencion;
    if (!objetivo) return reply(`《✧》 Responde a un mensaje o menciona a alguien.`);
    await sock.groupParticipantsUpdate(chat, [objetivo], tipo);
    return sock.sendMessage(chat, {
        text: `${tipo === 'promote' ? '✅ Ahora es admin:' : '✅ Ya no es admin:'} @${String(objetivo).split('@')[0]}`,
        mentions: [objetivo]
    }, { quoted: msg });
};

export default {
    command: ['promote', 'promover', 'daradmin'],
    description: 'Hace admin a alguien (responde o menciona)',
    category: 'admin',
    group: true,
    run: accion('promote')
};
