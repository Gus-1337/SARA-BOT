export default {
    command: ['tagall', 'todos'],
    description: 'Menciona a todos en el grupo',
    category: 'admin',
    group: true,
    run: async ({ sock, msg, chat, participants, isAdmin, isOwner, reply, text }: any) => {
        if (!isAdmin && !isOwner) return reply('《✧》 Solo los admins pueden usar este comando.');
        const lista = participants.map((p: any) => p.id);
        if (!lista.length) return reply('⚠️ No hay miembros.');
        const cuerpo = `✦ *${text || 'ATENCIÓN'}*\n\n` + lista.map((id: string) => `▸ @${String(id).split('@')[0]}`).join('\n');
        return sock.sendMessage(chat, { text: cuerpo, mentions: lista }, { quoted: msg });
    }
};
