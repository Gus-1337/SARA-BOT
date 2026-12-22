export default {
    command: ['me', 'miid'],
    description: 'Muestra información detallada de tu ID',
    category: 'main',
    run: async ({ sock, msg, chat, sender, pushName, isOwner }: any) => {
        const { resolverNumeros } = await import('../../lib/lid.ts');
        const { numeros } = await resolverNumeros(sock, msg, chat);
        const jid = String(sender || '');
        const esLid = /@lid$/i.test(jid);
        const lid = esLid ? jid.split('@')[0].split(':')[0].replace(/\D/g, '') : '';
        const numero = numeros[0] || (esLid ? '' : jid.split('@')[0].split(':')[0].replace(/\D/g, ''));
        const lineas = [
            '✰ INFORMACIÓN DE USUARIO',
            `> 👤 Nombre: ${pushName}`,
            `> 🆔 JID: \`${jid}\``,
            numero ? `> 🔢 Número: ${numero}` : '',
            lid ? `> 🔒 LID: ${lid}` : '',
            `> 💬 Chat: \`${chat}\``,
            `> 👑 Owner: ${isOwner ? 'Sí' : 'No'}`
        ].filter(Boolean);
        const texto = lineas.join('\n');

        return sock.sendMessage(chat, { text: texto }, { quoted: msg });
    }
};
