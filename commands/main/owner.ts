import { config } from '../../config.ts';

export default {
    command: ['owner', 'creador', 'dev'],
    description: 'Muestra el contacto del creador del bot',
    category: 'main',
    group: true,
    run: ({ sock, msg, chat }: any) => {
        const ownerNumber = config.owner[0];
        const ownerName = config.devName;

        const vcard =
            `BEGIN:VCARD\n` +
            `VERSION:3.0\n` +
            `FN:${ownerName}\n` +
            `ORG:${config.botName}\n` +
            `TEL;type=CELL;type=VOICE;waid=${ownerNumber}:${ownerNumber}\n` +
            `END:VCARD`;

        return sock.sendMessage(chat, {
            contacts: {
                displayName: ownerName,
                contacts: [{ vcard }]
            }
        }, { quoted: msg });
    }
};
