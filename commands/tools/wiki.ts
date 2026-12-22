const UA = 'SARA-BOT/1.0 (https://github.com/Gus-1337/SARA-BOT)';

const resumen = async (titulo: string) => {
    const res = await fetch(`https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titulo)}`, {
        headers: { 'User-Agent': UA },
        signal: AbortSignal.timeout(15000)
    });
    if (!res.ok) throw new Error('no encontré ese artículo');
    return res.json();
};

const buscarTitulo = async (q: string): Promise<string | null> => {
    const res = await fetch(`https://es.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&srlimit=1`, {
        headers: { 'User-Agent': UA },
        signal: AbortSignal.timeout(15000)
    });
    const d: any = await res.json();
    return d?.query?.search?.[0]?.title || null;
};

export default {
    command: ['wiki', 'wikipedia'],
    description: 'Busca en Wikipedia',
    category: 'tools',
    run: async ({ args, reply, usedPrefix }: any) => {
        const q = String((args || []).join(' ') || '').trim();
        if (!q) return reply(`《✧》 Usa: ${usedPrefix}wiki <tema>`);
        try {
            let d: any;
            try { d = await resumen(q); } catch {
                const titulo = await buscarTitulo(q);
                if (!titulo) throw new Error('no encontré ese artículo');
                d = await resumen(titulo);
            }
            const extracto = String(d?.extract || '').slice(0, 900);
            if (!extracto) throw new Error('sin contenido');
            return reply(`✦ *${d.title}*\n\n${extracto}\n\n> ${d.content_urls?.desktop?.page || ''}`);
        } catch (e: any) {
            return reply(`❌ ${String(e?.message || e).slice(0, 100)}`);
        }
    }
};
