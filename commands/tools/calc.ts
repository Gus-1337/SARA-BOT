export default {
    command: ['calc', 'calcular'],
    description: 'Calcula una operación matemática',
    category: 'tools',
    run: async ({ args, reply, usedPrefix }: any) => {
        const expr = String((args || []).join(' ') || '').trim();
        if (!expr) return reply(`《✧》 Usa: ${usedPrefix}calc 2+2*5`);
        if (!/^[\d\s+\-*/().,%^]+$/.test(expr)) return reply('⚠️ Solo números y operadores (+ - * / % ^).');
        try {
            const limpio = expr.replace(/\^/g, '**').replace(/%/g, '/100');
            const valor = Function(`"use strict"; return (${limpio});`)();
            if (typeof valor !== 'number' || !Number.isFinite(valor)) throw new Error('resultado inválido');
            return reply(`✦ ${expr} = *${valor}*`);
        } catch {
            return reply('❌ No pude calcular eso.');
        }
    }
};
