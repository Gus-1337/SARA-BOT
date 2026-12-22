import { usuario, guardarUsuario, money, coin, titulo, formatDuration, MIN, coinMultiplier, sumar, buffActivo } from '../../lib/economia.ts';

const ESPERA = 5 * MIN;
const TRABAJOS = ['repartidor', 'programador', 'barista', 'profesor', 'diseñador', 'mecánico', 'cocinero', 'streamer'];

export default {
    command: ['work', 'trabajar'],
    description: 'Trabaja para ganar monedas',
    category: 'economy',
    run: async ({ sender, reply }: any) => {
        const u = usuario(sender);
        if (!u) return reply('⚠️ No pude leer tu cuenta.');
        const ahora = Date.now();
        const espera = buffActivo(u, 'energy') ? ESPERA / 2 : ESPERA;
        if (ahora - (u.lastWork || 0) < espera) {
            return reply(`⏳ Descansa un poco. Vuelve en ${formatDuration(espera - (ahora - u.lastWork))}.`);
        }
        const base = 2000 + Math.floor(Math.random() * 3000);
        const premio = base * coinMultiplier(u);
        sumar(u, premio);
        u.lastWork = ahora;
        guardarUsuario(sender, u);
        const trabajo = TRABAJOS[Math.floor(Math.random() * TRABAJOS.length)];
        return reply(`${titulo('TRABAJO')}\n\n  ▸ trabajaste de ${trabajo}\n  ▸ ganaste +${money(premio)} ${coin()}\n  ▸ saldo ${money(u.coins)} ${coin()}`);
    }
};
