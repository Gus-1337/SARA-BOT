import { usuario, guardarUsuario, money, coin, titulo, formatDuration, DIA, GANANCIA_BASE, coinMultiplier, sumar } from '../../lib/economia.ts';

const BASE = 30000;
const PASO = 5000;

export default {
    command: ['daily', 'diario'],
    description: 'Reclama tu recompensa diaria',
    category: 'economy',
    run: async ({ sender, reply }: any) => {
        const u = usuario(sender);
        if (!u) return reply('⚠️ No pude leer tu cuenta.');
        const ahora = Date.now();
        const diff = ahora - (u.lastDaily || 0);
        if (u.lastDaily && diff < DIA) {
            return reply(`${titulo('DIARIO')}\n\n  ▸ ya reclamaste hoy\n  ▸ vuelve en ${formatDuration(DIA - diff)}\n  ▸ racha ${u.streak || 0} día(s)`);
        }
        const perdio = u.lastDaily > 0 && diff > 2 * DIA;
        const racha = (perdio ? 0 : u.streak || 0) + 1;
        const premio = (BASE + (racha - 1) * PASO) * coinMultiplier(u) * GANANCIA_BASE;
        const siguiente = (BASE + racha * PASO) * GANANCIA_BASE;
        sumar(u, premio);
        u.streak = racha;
        u.lastDaily = ahora;
        guardarUsuario(sender, u);
        return reply(`${titulo('DIARIO')}\n\n  ▸ racha ${racha} día(s)\n  ▸ ganaste +${money(premio)} ${coin()}\n  ▸ saldo ${money(u.coins)} ${coin()}\n  ▸ mañana +${money(siguiente)} ${coin()}${perdio ? '\n  ▸ perdiste la racha' : ''}`);
    }
};
