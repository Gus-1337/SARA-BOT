import { usuario, guardarUsuario, money, coin, titulo, total } from '../../lib/economia.ts';

export default {
    command: ['deposit', 'depositar', 'dep'],
    description: 'Deposita monedas en el banco',
    category: 'economy',
    run: async ({ sender, args, reply }: any) => {
        const u = usuario(sender);
        if (!u) return reply('⚠️ No pude leer tu cuenta.');
        const raw = String((args || [])[0] || '').toLowerCase();
        const monto = ['all', 'todo', 'max'].includes(raw) ? (u.coins || 0) : Math.floor(Number(raw.replace(/[^\d]/g, '')));
        if (!Number.isFinite(monto) || monto <= 0) return reply('《✧》 Usa: .deposit <monto|all>');
        if ((u.coins || 0) < monto) return reply(`⚠️ Solo tienes ${money(u.coins)} ${coin()} en cartera.`);
        u.coins -= monto;
        u.banco = (u.banco || 0) + monto;
        guardarUsuario(sender, u);
        return reply(`${titulo('DEPÓSITO')}\n\n  ▸ depositaste ${money(monto)} ${coin()}\n  ▸ banco ${money(u.banco)} ${coin()}\n  ▸ total ${money(total(u))} ${coin()}`);
    }
};
