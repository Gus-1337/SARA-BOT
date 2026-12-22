import { usuario, guardarUsuario, money, coin, titulo, parseApuesta, sumar } from '../../lib/economia.ts';

export default {
    command: ['coinflip', 'flip', 'cf'],
    description: 'Apuesta cara o cruz',
    category: 'economy',
    run: async ({ sender, args, reply, usedPrefix }: any) => {
        const u = usuario(sender);
        if (!u) return reply('⚠️ No pude leer tu cuenta.');
        const apuesta = parseApuesta(String((args || [])[0] || ''), u.coins || 0);
        if ('error' in apuesta) return reply(`⚠️ ${apuesta.error}`);
        const { bet } = apuesta;
        const gana = Math.random() < 0.5;
        if (gana) {
            sumar(u, bet);
            guardarUsuario(sender, u);
            return reply(`${titulo('COINFLIP')}\n\n  ▸ 🪙 salió ${Math.random() < 0.5 ? 'cara' : 'cruz'}\n  ▸ ganaste +${money(bet)} ${coin()}\n  ▸ saldo ${money(u.coins)} ${coin()}`);
        }
        u.coins -= bet;
        guardarUsuario(sender, u);
        return reply(`${titulo('COINFLIP')}\n\n  ▸ perdiste -${money(bet)} ${coin()}\n  ▸ saldo ${money(u.coins)} ${coin()}\n> Ej: ${usedPrefix}cf 500`);
    }
};
