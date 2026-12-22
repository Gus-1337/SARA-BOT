import { usuario, money, coin, titulo, formatDuration, buffActivo } from '../../lib/economia.ts';

export default {
    command: ['inventory', 'inv', 'inventario'],
    description: 'Muestra tu inventario y buffs',
    category: 'economy',
    run: async ({ sender, reply }: any) => {
        const u = usuario(sender);
        if (!u) return reply('⚠️ No pude leer tu cuenta.');
        const items = Object.entries(u.inventario || {}).filter(([, n]) => n > 0);
        const activos = (u.buffs || []).filter((b) => b.hasta > Date.now());
        const lineas = [
            ...(items.length ? items.map(([n, c]) => `  ▸ ${n} x${c}`) : ['  ▸ sin objetos']),
            ...(activos.length ? activos.map((b) => `  ▸ buff ${b.id} · ${formatDuration(b.hasta - Date.now())}`) : [])
        ];
        return reply(`${titulo('INVENTARIO')}\n\n${lineas.join('\n')}\n\n  ▸ saldo ${money(u.coins)} ${coin()}`);
    }
};
