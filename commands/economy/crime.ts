import { usuario, guardarUsuario, money, coin, titulo, formatDuration, MIN, coinMultiplier, sumar, buffActivo } from '../../lib/economia.ts';

const ESPERA = 10 * MIN;

export default {
    command: ['crime', 'crimen'],
    description: 'Intenta un crimen (puede salir mal)',
    category: 'economy',
    run: async ({ sender, reply }: any) => {
        const u = usuario(sender);
        if (!u) return reply('⚠️ No pude leer tu cuenta.');
        const ahora = Date.now();
        const espera = buffActivo(u, 'energy') ? ESPERA / 2 : ESPERA;
        if (ahora - (u.lastCrime || 0) < espera) {
            return reply(`⏳ Espera un poco. Vuelve en ${formatDuration(espera - (ahora - u.lastCrime))}.`);
        }
        const exito = Math.random() < 0.55;
        u.lastCrime = ahora;
        if (exito) {
            const premio = Math.round((4000 + Math.random() * 6000) * coinMultiplier(u));
            sumar(u, premio);
            guardarUsuario(sender, u);
            return reply(`${titulo('CRIMEN')}\n\n  ▸ salió bien\n  ▸ ganaste +${money(premio)} ${coin()}\n  ▸ saldo ${money(u.coins)} ${coin()}`);
        }
        const multa = Math.min(u.coins || 0, 1500 + Math.floor(Math.random() * 2500));
        u.coins = (u.coins || 0) - multa;
        guardarUsuario(sender, u);
        return reply(`${titulo('CRIMEN')}\n\n  ▸ te atraparon\n  ▸ perdiste -${money(multa)} ${coin()}\n  ▸ saldo ${money(u.coins)} ${coin()}`);
    }
};
