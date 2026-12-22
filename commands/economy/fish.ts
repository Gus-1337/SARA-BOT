import { usuario, guardarUsuario, money, coin, titulo, formatDuration, MIN, coinMultiplier, sumar, buffActivo } from '../../lib/economia.ts';

const ESPERA = 6 * MIN;
const PECES = [
    { n: 'sardina', v: 600 }, { n: 'trucha', v: 1400 }, { n: 'salmón', v: 2600 },
    { n: 'atún', v: 4000 }, { n: 'bagre', v: 1800 }, { n: 'dorado', v: 5200 }
];

export default {
    command: ['fish', 'pescar'],
    description: 'Pesca para ganar monedas',
    category: 'economy',
    run: async ({ sender, reply }: any) => {
        const u = usuario(sender);
        if (!u) return reply('⚠️ No pude leer tu cuenta.');
        const ahora = Date.now();
        const espera = buffActivo(u, 'energy') ? ESPERA / 2 : ESPERA;
        if (ahora - (u.lastFish || 0) < espera) {
            return reply(`⏳ Los peces se fueron. Vuelve en ${formatDuration(espera - (ahora - u.lastFish))}.`);
        }
        const p = PECES[Math.floor(Math.random() * PECES.length)];
        const premio = Math.round(p.v * coinMultiplier(u) * (0.8 + Math.random() * 0.6));
        sumar(u, premio);
        u.lastFish = ahora;
        u.inventario[p.n] = (u.inventario[p.n] || 0) + 1;
        guardarUsuario(sender, u);
        return reply(`${titulo('PESCA')}\n\n  ▸ pescaste ${p.n}\n  ▸ ganaste +${money(premio)} ${coin()}\n  ▸ saldo ${money(u.coins)} ${coin()}`);
    }
};
