import { usuario, guardarUsuario, money, coin, titulo, formatDuration, MIN } from '../../lib/economia.ts';

const ESPERA = 15 * MIN;

export default {
    command: ['rob', 'robar'],
    description: 'Intenta robarle a alguien (respondiendo o citando)',
    category: 'economy',
    run: async ({ sender, msg, reply }: any) => {
        const u = usuario(sender);
        if (!u) return reply('⚠️ No pude leer tu cuenta.');
        const ahora = Date.now();
        if (ahora - (u.lastRobo || 0) < ESPERA) {
            return reply(`⏳ Espera. Vuelve en ${formatDuration(ESPERA - (ahora - u.lastRobo))}.`);
        }
        const ctx = (Object.values(msg?.message || {}).find((v: any) => v?.contextInfo) as any)?.contextInfo;
        const destino = ctx?.mentionedJid?.[0] || ctx?.participant;
        if (!destino) return reply('《✧》 Responde a un mensaje o menciona a alguien.\n> Ej: .rob @alguien');
        if (String(destino).split('@')[0] === String(sender).split('@')[0]) return reply('⚠️ No te robes a ti mismo.');
        const otro = usuario(destino);
        if (!otro) return reply('⚠️ No pude leer la cuenta de esa persona.');
        u.lastRobo = ahora;
        const exito = Math.random() < 0.45;
        if (!exito) {
            const multa = Math.min(u.coins || 0, 1000 + Math.floor(Math.random() * 2000));
            u.coins = (u.coins || 0) - multa;
            guardarUsuario(sender, u);
            return reply(`${titulo('ROBO')}\n\n  ▸ falló\n  ▸ perdiste -${money(multa)} ${coin()}\n  ▸ saldo ${money(u.coins)} ${coin()}`);
        }
        const robo = Math.min(otro.coins || 0, Math.max(500, Math.floor((otro.coins || 0) * 0.25)));
        if (robo <= 0) {
            guardarUsuario(sender, u);
            return reply(`${titulo('ROBO')}\n\n  ▸ esa persona no tiene monedas en cartera.`);
        }
        otro.coins = (otro.coins || 0) - robo;
        u.coins = (u.coins || 0) + robo;
        guardarUsuario(sender, u);
        guardarUsuario(destino, otro);
        return reply(`${titulo('ROBO')}\n\n  ▸ robaste ${money(robo)} ${coin()}\n  ▸ saldo ${money(u.coins)} ${coin()}`);
    }
};
