import { objetivoDe, cabecera } from '../../lib/grupos.ts';

export default {
    command: ['warns', 'advertencias'],
    description: 'Muestra las advertencias de alguien',
    category: 'admin',
    group: true,
    run: async ({ msg, chat, sender, reply }: any) => {
        const objetivo = objetivoDe(msg) || sender;
        const meta = (globalThis as any).__saraWarns ||= new Map<string, number>();
        const total = meta.get(`${chat}:${objetivo}`) || 0;
        return reply(`${cabecera('ADVERTENCIAS')}\n\n  ▸ @${String(objetivo).split('@')[0].split(':')[0]} tiene ${total}/3`);
    }
};
