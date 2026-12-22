export default {
    command: ['me', 'miid'],
    description: 'Muestra información detallada de tu ID',
    category: 'main',
    run: async ({ sock, msg, chat, sender, pushName, isOwner, isGroup }: any) => {
        const digitos = String(sender || '').split('@')[0].split(':')[0].replace(/\D/g, '');
        const texto =
`✰ INFORMACIÓN DE USUARIO
> 👤 Nombre: ${pushName}
> 🆔 JID: \`${sender}\`
> 🔢 Número: ${digitos || '—'}
> 💬 Chat: \`${chat}\`
> 👑 Owner: ${isOwner ? 'Sí' : 'No'}
> 🛡️ Admin: ${isGroup ? '—' : 'N/A (Chat Privado)'}`;

        return sock.sendMessage(chat, { text: texto }, { quoted: msg });
    }
};
