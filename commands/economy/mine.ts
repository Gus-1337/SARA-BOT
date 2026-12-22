import { usuario, guardarUsuario, money, coin, titulo, formatDuration, MIN, coinMultiplier, sumar, buffActivo } from '../../lib/economia.ts';

const ESPERA = 8 * MIN;
const MINERALES = [
    { n: 'carbón', v: 800 }, { n: 'hierro', v: 1500 }, { n: 'oro', v: 3200 },
    { n: 'diamante', v: 6000 }, { n: 'esmeralda', v: 4500 }
];

export default {
    command: ['mine', 'minar'],
    description: 'Mina minerales para ganar monedas',
    category: 'economy',
    run: async ({ sender, reply }: any) => {
        const u = usuario(sender);
        if (!u) return reply('⚠️ No pude leer tu cuenta.');
        const ahora = Date.now();
        const espera = buffActivo(u, 'energy') ? ESPERA / 2 : ESPERA;
        if (ahora - (u.lastMine || 0) < espera) {
            return reply(`⏳ La mina está ocupada. Vuelve en ${formatDuration(espera - (ahora - u.lastMine))}.`);
        }
        const m = MINERALES[Math.floor(Math.random() * MINERALES.length)];
        const premio = Math.round(m.v * coinMultiplier(u) * (0.8 + Math.random() * 0.6));
        sumar(u, premio);
        u.lastMine = ahora;
        u.inventario[m.n] = (u.inventario[m.n] || 0) + 1;
        guardarUsuario(sender, u);
        return reply(`${titulo('MINA')}\n\n  ▸ encontraste ${m.n}\n  ▸ ganaste +${money(premio)} ${coin()}\n  ▸ saldo ${money(u.coins)} ${coin()}`);
    }
};
