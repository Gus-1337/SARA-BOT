export default {
    command: ['dado', 'dados'],
    description: 'Lanza un dado',
    category: 'fun',
    run: async ({ reply }: any) => {
        const n = Math.floor(Math.random() * 6) + 1;
        return reply(`🎲 Salio un *${n}*`);
    }
};
