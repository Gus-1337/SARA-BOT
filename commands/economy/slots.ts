import { usuario, guardarUsuario, money, coin, titulo, parseApuesta } from '../../lib/economia.ts';

const SIMBOLOS = ['🍒', '🔔', '💎', '🍋', '⭐', '7️⃣'];

export default {
    command: ['slots', 'tragaperras', 'tragamonedas'],
    description: 'Juega a la tragamonedas',
    category: 'economy',
    run: async ({ sender, args, reply }: any) => {
        const u = usuario(sender);
        if (!u) return reply('⚠️ No pude leer tu cuenta.');
        const apuesta = parseApuesta(String((args || [])[0] || ''), u.coins || 0);
        if ('error' in apuesta) return reply(`⚠️ ${apuesta.error}`);
        const { bet } = apuesta;
        const r = [0, 1, 2].map(() => SIMBOLOS[Math.floor(Math.random() * SIMBOLOS.length)]);
        const iguales = r[0] === r[1] && r[1] === r[2];
        const dos = !iguales && (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]);
        let premio = 0;
        if (iguales) premio = r[0] === '7️⃣' ? bet * 10 : bet * 5;
        else if (dos) premio = Math.round(bet * 1.5);
        u.coins = (u.coins || 0) - bet + premio;
        guardarUsuario(sender, u);
        const linea = r.join(' ┃ ');
        return reply(`${titulo('SLOTS')}\n\n  ▸ ${linea}\n  ▸ ${premio ? `ganaste +${money(premio)}` : 'sin suerte'} ${coin()}\n  ▸ saldo ${money(u.coins)} ${coin()}`);
    }
};
