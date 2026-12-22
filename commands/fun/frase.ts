const FRASES = [
    'El que madruga, se queda dormido en la tarde.',
    'No es que no pueda, es que no me da la gana.',
    'La suerte es el resultado de la constancia.',
    'Hoy es un buen día para no hacer nada.',
    'Si no duele, es cardio.',
    'El código funciona, no lo toques.',
    'Nada es imposible si nadie te ve intentarlo.',
    'Mañana empiezo. Como ayer.',
    'El que entiende, entiende.',
    'Un café más y lo resuelvo.'
];

export default {
    command: ['frase', 'consejo'],
    description: 'Te tira una frase aleatoria',
    category: 'fun',
    run: async ({ reply }: any) => {
        const f = FRASES[Math.floor(Math.random() * FRASES.length)];
        return reply(`✦ ${f}`);
    }
};
