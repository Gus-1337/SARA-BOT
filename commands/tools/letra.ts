const API = 'https://api.stellarwa.xyz';
const KEY = 'proyectsV2';

export default {
    command: ['letra', 'lyrics'],
    description: 'Busca la letra de una canción',
    category: 'tools',
    run: async ({ args, reply, usedPrefix }: any) => {
        const q = String((args || []).join(' ') || '').trim();
        if (!q) return reply(`《✧》 Usa: ${usedPrefix}letra <canción>`);
        try {
            const res = await fetch(`${API}/tools/lyrics?query=${encodeURIComponent(q)}&key=${KEY}`, { signal: AbortSignal.timeout(20000) });
            const d: any = await res.json();
            const item = Array.isArray(d?.data) ? d.data[0] : null;
            if (!item?.lyrics) throw new Error('no encontré la letra');
            const letra = String(item.lyrics).slice(0, 2500);
            return reply(`✦ *${item.title}*\n> ${item.artist}\n\n${letra}`);
        } catch (e: any) {
            return reply(`❌ ${String(e?.message || e).slice(0, 100)}`);
        }
    }
};
