import { usuario, guardarUsuario, money, coin, titulo, TIENDA, gastar, agregarBuff, buffActivo, formatDuration } from '../../lib/economia.ts';

export default {
    command: ['shop', 'tienda', 'comprar', 'buy'],
    description: 'Tienda de buffs',
    category: 'economy',
    run: async ({ sender, args, reply, usedPrefix }: any) => {
        const u = usuario(sender);
        if (!u) return reply('⚠️ No pude leer tu cuenta.');
        const pedido = String((args || [])[0] || '').toLowerCase();

        if (!pedido) {
            const filas = TIENDA.map((t, i) => `  ${i + 1}. ${t.nombre} — ${money(t.precio)} ${coin()}\n     ${t.desc}`);
            return reply(`${titulo('TIENDA')}\n\n${filas.join('\n')}\n\n> Compra con ${usedPrefix}shop <nombre>`);
        }

        const item = TIENDA.find((t) => t.id === pedido || t.nombre.toLowerCase().includes(pedido));
        if (!item) return reply(`⚠️ No existe ese artículo.\n> Usa ${usedPrefix}shop para ver la lista.`);
        if (buffActivo(u, item.buff!)) return reply(`⚠️ Ya tienes ${item.nombre} activo (${formatDuration(u.buffs.find((b) => b.id === item.buff && b.hasta > Date.now())!.hasta - Date.now())}).`);
        if (!gastar(u, item.precio)) return reply(`⚠️ Necesitas ${money(item.precio)} ${coin()}.`);
        agregarBuff(u, item.buff!, item.ms!);
        guardarUsuario(sender, u);
        return reply(`${titulo('COMPRA')}\n\n  ▸ compraste ${item.nombre}\n  ▸ duración ${formatDuration(item.ms!)}\n  ▸ saldo ${money(u.coins)} ${coin()}`);
    }
};
