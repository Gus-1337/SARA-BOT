const cache = new Map<string, { buf: Buffer; at: number }>();
const TTL = 10 * 60 * 1000;

export const bajarImagen = async (url: string): Promise<Buffer | null> => {
    if (!url) return null;
    const previo = cache.get(url);
    if (previo && Date.now() - previo.at < TTL) return previo.buf;
    try {
        const r = await fetch(url, {
            headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) SARA-BOT/1.0', Accept: 'image/*,*/*' },
            signal: AbortSignal.timeout(15000),
            redirect: 'follow'
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length < 100) throw new Error('imagen vacía');
        cache.set(url, { buf, at: Date.now() });
        return buf;
    } catch (e: any) {
        console.log(`[SARA] no pude bajar la imagen ${url.slice(0, 80)}:`, String(e?.message || e).slice(0, 120));
        return null;
    }
};
