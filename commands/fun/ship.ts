export default {
    command: ['ship', 'amor'],
    description: 'Calcula el amor entre dos personas',
    category: 'fun',
    run: async ({ msg, sender, args, reply }: any) => {
        const ctx = (Object.values(msg?.message || {}).find((v: any) => v?.contextInfo) as any)?.contextInfo;
        const numero = String((args || []).join(' ')).replace(/\D/g, '');
        const otro = ctx?.mentionedJid?.[0] || ctx?.participant || (numero.length >= 8 ? numero + '@s.whatsapp.net' : null);
        if (!otro) return reply('《✧》 Menciona a alguien, responde a su mensaje o escribe su número.');
        const a = String(sender).split('@')[0].split(':')[0];
        const b = String(otro).split('@')[0].split(':')[0];
        const semilla = [a, b].sort().join('-');
        let suma = 0;
        for (const c of semilla) suma = (suma * 31 + c.charCodeAt(0)) % 1000003;
        const pct = suma % 101;
        const barra = '█'.repeat(Math.round(pct / 10)) + '░'.repeat(10 - Math.round(pct / 10));
        const frase = pct > 80 ? '¡Van perfectos!' : pct > 50 ? 'Buen match.' : pct > 25 ? 'Hay potencial.' : 'Mejor amigos.';
        return reply(`💘 *${a}* + *${b}*\n${barra} ${pct}%\n${frase}`);
    }
};
