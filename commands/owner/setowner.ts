import { agregarOwnerExtra, quitarOwnerExtra, leerOwnersExtra } from '../../lib/owners.ts';

export default {
    command: ['addowner', 'setowner', 'delowner'],
    description: 'Agrega o quita owners extra',
    category: 'owner',
    owner: true,
    run: async ({ args, reply, usedPrefix, msg }: any) => {
        const nombre = String(msg?.message?.conversation || '').toLowerCase();
        const numero = String((args || []).join(' ')).replace(/\D/g, '');
        const esQuitar = /delowner/.test(nombre) || /^(del|quitar|remove)$/i.test(String(args || '').trim());
        if (!numero) return reply(`《✧》 Usa ${usedPrefix}setowner <numero>`);
        if (esQuitar) {
            const listo = quitarOwnerExtra(numero);
            return reply(listo ? `✅ Owner quitado: +${numero}` : `⚠️ Ese número no es owner extra.`);
        }
        const listo = agregarOwnerExtra(numero);
        return reply(listo ? `✅ Owner agregado: +${numero}\n> Total: ${leerOwnersExtra().length}` : `⚠️ Ese número ya es owner.`);
    }
};
