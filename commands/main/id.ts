export default {
    command: ['me', 'miid'],
    description: 'Muestra información detallada de tu ID',
    category: 'main',
    run: async ({ sock, msg, chat, sender, pushName, isOwner }: any) => {
        const { resolverNumeros } = await import('../../lib/lid.ts');
        const { numeros } = await resolverNumeros(sock, msg, chat);
        const { config } = await import('../../config.ts');
        const jid = String(sender || '');
        const esLid = /@lid$/i.test(jid);
        const digitos = (x: string) => String(x || '').split('@')[0].split(':')[0].replace(/\D/g, '');
        const lid = esLid ? digitos(jid) : '';
        let numero = numeros[0] || (esLid ? '' : digitos(jid));
        if (!numero && esLid) {
            const dueLid = (config.owner || []).map(digitos).includes(lid);
            if (dueLid) {
                const pn = (config.owner || []).map(digitos).find((n) => n.length <= 13 && n !== lid);
                if (pn) numero = pn;
            }
        }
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
