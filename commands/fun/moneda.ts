export default {
    command: ['moneda', 'caraocruz'],
    description: 'Lanza una moneda',
    category: 'fun',
    run: async ({ reply }: any) => {
        const c = Math.random() < 0.5 ? 'Cara' : 'Cruz';
        return reply(`🪙 ${c}`);
    }
};
