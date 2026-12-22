import { objetivoDe, cabecera } from '../../lib/grupos.ts';

const MAX = 3;

export default {
    command: ['warn', 'advertir'],
    description: 'Advierte a alguien (a las 3 lo saca)',
    category: 'admin',
    group: true,
    run: async ({ sock, msg, chat, args, isAdmin, isOwner, botAdmin, reply, sender, participants }: any) => {
        if (!isAdmin && !isOwner) return reply('《✧》 Solo los admins pueden usar este comando.');
        const objetivo = objetivoDe(msg);
        if (!objetivo) return reply('《✧》 Responde a un mensaje o menciona a alguien.');
        const motivo = String((args || []).join(' ') || 'sin motivo').replace(/@\d+/g, '').trim();
        const meta = (globalThis as any).__saraWarns ||= new Map<string, number>();
        const clave = `${chat}:${objetivo}`;
        const total = (meta.get(clave) || 0) + 1;
        meta.set(clave, total);
        const men = `@${String(objetivo).split('@')[0].split(':')[0]}`;
        if (total >= MAX && botAdmin) {
            await sock.groupParticipantsUpdate(chat, [objetivo], 'remove').catch(() => null);
            meta.delete(clave);
            return sock.sendMessage(chat, { text: `${cabecera('EXPULSADO')}\n\n  ▸ ${men} llegó a ${MAX} advertencias\n  ▸ motivo: ${motivo}`, mentions: [objetivo] }, { quoted: msg });
        }
        return sock.sendMessage(chat, { text: `${cabecera('ADVERTENCIA')}\n\n  ▸ usuario  ${men}\n  ▸ motivo   ${motivo}\n  ▸ van ${total}/${MAX}`, mentions: [objetivo] }, { quoted: msg });
    }
};
