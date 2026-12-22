const RESPUESTAS = [
    'Sí, definitivamente.', 'Sin duda alguna.', 'Claro que sí.', 'Todo apunta a que sí.',
    'Puede ser, pero no estoy seguro.', 'Pregunta de nuevo más tarde.', 'Mejor no te digo ahora.',
    'No cuentes con eso.', 'Definitivamente no.', 'Mis fuentes dicen que no.'
];

export default {
    command: ['8ball', 'bola8'],
    description: 'La bola mágica responde',
    category: 'fun',
    run: async ({ args, reply, usedPrefix }: any) => {
        const q = String((args || []).join(' ') || '').trim();
        if (!q) return reply(`《✧》 Usa: ${usedPrefix}8ball <pregunta>`);
        const r = RESPUESTAS[Math.floor(Math.random() * RESPUESTAS.length)];
        return reply(`🎱 *${q}*\n➜ ${r}`);
    }
};
