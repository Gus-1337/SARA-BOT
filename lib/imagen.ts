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

const esMedia = (c: any) => Boolean(c?.image || c?.video || c?.audio || c?.document || c?.sticker);

export const reforzarEnvios = (sock: any): void => {
    const original = sock.sendMessage.bind(sock);
    sock.sendMessage = async (jid: string, contenido: any, opciones?: any) => {
        if (contenido?.image && typeof contenido.image === 'object' && contenido.image.url) {
            const buf = await bajarImagen(contenido.image.url);
            if (buf) contenido = { ...contenido, image: buf };
        }
        try {
            return await original(jid, contenido, opciones);
        } catch (e: any) {
            if (!esMedia(contenido)) throw e;
            console.log('[SARA] falló la subida de media, refrescando servidores y reintentando:', String(e?.message || e).slice(0, 120));
            try {
                if (typeof sock.refreshMediaConn === 'function') await sock.refreshMediaConn(true);
            } catch {}
            await new Promise((r) => setTimeout(r, 500));
            return await original(jid, contenido, opciones);
        }
    };
};
