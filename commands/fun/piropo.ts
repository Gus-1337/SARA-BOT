const PIROPOS = [
    'Si las buenas vibras tuvieran cara, tendrían la tuya.',
    'Tu sonrisa le alegra el día a cualquiera.',
    'Habrá muchas estrellas, pero ninguna como vos.',
    'Tu forma de hablar es pura calma.',
    'Eres la razón por la que la palabra "bello" existe.',
    'Ser como eres ya es suficiente.'
];
export default {
    command: ['piropo', 'halago'],
    description: 'Te tira un piropo',
    category: 'fun',
    run: async ({ reply }: any) => {
        const p = PIROPOS[Math.floor(Math.random() * PIROPOS.length)];
        return reply(`✦ ${p}`);
    }
};
