import { usuario, guardarUsuario, money, coin, titulo, total } from '../../lib/economia.ts';

export default {
    command: ['withdraw', 'retirar', 'ret'],
    description: 'Retira monedas del banco',
    category: 'economy',
    run: async ({ sender, args, reply }: any) => {
        const u = usuario(sender);
        if (!u) return reply('⚠️ No pude leer tu cuenta.');
        const raw = String((args || [])[0] || '').toLowerCase();
        const monto = ['all', 'todo', 'max'].includes(raw) ? (u.banco || 0) : Math.floor(Number(raw.replace(/[^\d]/g, '')));
        if (!Number.isFinite(monto) || monto <= 0) return reply('《✧》 Usa: .withdraw <monto|all>');
        if ((u.banco || 0) < monto) return reply(`⚠️ Solo tienes ${money(u.banco)} ${coin()} en el banco.`);
        u.banco -= monto;
        u.coins = (u.coins || 0) + monto;
        guardarUsuario(sender, u);
        return reply(`${titulo('RETIRO')}\n\n  ▸ retiraste ${money(monto)} ${coin()}\n  ▸ cartera ${money(u.coins)} ${coin()}\n  ▸ total ${money(total(u))} ${coin()}`);
    }
};
