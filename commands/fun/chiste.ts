const CHISTES = [
    '¿Qué le dice un 0 a un 8? Bonito cinturón.',
    '¿Cómo se despiden los químicos? Ácido un placer.',
    '¿Qué le dice un techo a otro? Techo de menos.',
    'Programador: "Voy a dormir 5 minutos". 3 horas después: "solo un bug más".',
    '¿Por qué el libro de matemáticas estaba triste? Porque tenía muchos problemas.'
];
export default {
    command: ['chiste', 'broma'],
    description: 'Te tira un chiste',
    category: 'fun',
    run: async ({ reply }: any) => {
        const c = CHISTES[Math.floor(Math.random() * CHISTES.length)];
        return reply(`😄 ${c}`);
    }
};
