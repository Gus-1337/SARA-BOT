import { usuario, guardarUsuario, money, coin, titulo } from '../../lib/economia.ts';

export default {
    command: ['pay', 'pagar', 'transferir'],
    description: 'Transfiere monedas a alguien',
    category: 'economy',
    run: async ({ sender, args, msg, reply }: any) => {
        const u = usuario(sender);
        if (!u) return reply('⚠️ No pude leer tu cuenta.');
        const ctx = (Object.values(msg?.message || {}).find((v: any) => v?.contextInfo) as any)?.contextInfo;
        const destino = ctx?.mentionedJid?.[0] || ctx?.participant;
        const monto = Math.floor(Number(String((args || [])[1] || (args || [])[0] || '').replace(/[^\d]/g, '')));
        if (!destino) return reply('《✧》 Menciona a alguien o responde a su mensaje.\n> Ej: .pay @alguien 500');
        if (String(destino).split('@')[0].split(':')[0] === String(sender).split('@')[0].split(':')[0]) return reply('⚠️ No puedes pagarte a ti mismo.');
        if (!monto || monto <= 0) return reply('《✧》 Pon un monto válido.');
        if ((u.coins || 0) < monto) return reply(`⚠️ Solo tienes ${money(u.coins)} ${coin()}.`);
        const otro = usuario(destino);
        if (!otro) return reply('⚠️ No pude leer la cuenta del destinatario.');
        u.coins -= monto;
        otro.coins = (otro.coins || 0) + monto;
        guardarUsuario(sender, u);
        guardarUsuario(destino, otro);
        return reply(`${titulo('PAGO')}\n\n  ▸ le pagaste ${money(monto)} ${coin()}\n  ▸ saldo ${money(u.coins)} ${coin()}`);
    }
};
