const limpiar = (t: string) => t.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();

export default {
    command: ['noticias', 'news'],
    description: 'Noticias del día',
    category: 'tools',
    run: async ({ reply }: any) => {
        try {
            const res = await fetch('https://news.google.com/rss?hl=es-419&gl=PE&ceid=PE:es-419', { signal: AbortSignal.timeout(20000) });
            const xml = await res.text();
            const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 6);
            const filas = items.map((m, i) => {
                const titulo = limpiar((m[1].match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '');
                const link = ((m[1].match(/<link>(.*?)<\/link>/) || [])[1] || '').trim();
                return `  ${i + 1}. ${titulo}\n     ${link}`;
            });
            if (!filas.length) throw new Error('sin noticias');
            return reply(`╭─── ── ──────── ── ───╮\n   ✦ NOTICIAS\n╰─── ── ──────── ── ───╯\n\n${filas.join('\n\n')}`);
        } catch (e: any) {
            return reply(`❌ ${String(e?.message || e).slice(0, 100)}`);
        }
    }
};
