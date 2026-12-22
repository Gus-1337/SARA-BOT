import { config } from '../../config.ts';
import { leerOwnersExtra } from '../../lib/owners.ts';

export default {
    command: ['owners'],
    description: 'Muestra los owners del bot',
    category: 'owner',
    run: async ({ reply }: any) => {
        const base = (config.owner || []).map((n: any) => String(n).replace(/\D/g, '')).filter(Boolean);
        const extra = leerOwnersExtra().filter((n) => !base.includes(n));
        const todos = [...base, ...extra];
        const lineas = todos.map((n, i) => `  ${i + 1}. +${n}`);
        return reply(`╭─── ── ──────── ── ───╮\n   ♛ OWNERS\n╰─── ── ──────── ── ───╯\n\n${todos.length ? lineas.join('\n') : '  ▸ no hay owners'} `);
    }
};
