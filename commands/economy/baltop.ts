import { todos, money, coin, titulo, total } from '../../lib/economia.ts';

export default {
    command: ['baltop', 'topcoins', 'top'],
    description: 'Muestra los más ricos',
    category: 'economy',
    run: async ({ reply }: any) => {
        const lista = todos().sort((a, b) => total(b.u) - total(a.u)).slice(0, 10);
        if (!lista.length) return reply('⚠️ Todavía nadie tiene monedas.');
        const filas = lista.map((x, i) => `  ${i + 1}. +${x.jid} — ${money(total(x.u))} ${coin()}`);
        return reply(`${titulo('TOP RICOS')}\n\n${filas.join('\n')}`);
    }
};
