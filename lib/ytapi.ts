export const BASE = 'https://yt.apime.cyou';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const esperar = (s: number) => new Promise((r) => setTimeout(r, s * 1000));

export const yt = async (ruta: string, params: Record<string, any> = {}, ms = 25000, reintento = true): Promise<any> => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null && String(v) !== '') qs.set(k, String(v));
    }
    const url = `${BASE}${ruta}${qs.toString() ? '?' + qs.toString() : ''}`;
    const res = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(ms)
    });
    const txt = await res.text();
    if (res.status === 429) {
        let seg = 0;
        try {
            const j = JSON.parse(txt);
            seg = Number(j?.retryAfterSeconds) || 0;
        } catch {}
        if (reintento && seg > 0 && seg <= 15) {
            await esperar(seg);
            return yt(ruta, params, ms, false);
        }
        throw new Error('la api está ocupada, espera un momento' + (seg ? ` (${seg}s)` : ''));
    }
    let d: any;
    try {
        d = JSON.parse(txt);
    } catch {
        throw new Error('la api respondió ' + res.status);
    }
    if (d?.success === false) throw new Error(String(d.error || 'la api no devolvió datos'));
    return d;
};

export const idDe = (e: string): string | null => {
    const s = String(e || '');
    const m = s.match(/(?:v=|youtu\.be\/|shorts\/|live\/|embed\/)([\w-]{11})/) || s.match(/^([\w-]{11})$/);
    return m ? m[1] : null;
};

export const abre = (n: number, dec = 1) => {
    const u = [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']] as const;
    for (const [v, s] of u) {
        if (n >= v) return (n / v).toFixed(dec) + s;
    }
    return String(n ?? 0);
};

export const durBonita = (s: number) => {
    const t = Math.max(0, Math.round(s || 0));
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    const seg = t % 60;
    if (h) return `${h}h ${m}m ${seg}s`;
    return `${m}m ${seg}s`;
};

export const caja = (titulo: string, lineas: string[], pie = 'SARA-BOT') =>
`╭─── ── ──────── ── ───╮
   ✦ ${titulo}
╰─── ── ──────── ── ───╯

` + lineas.filter(Boolean).map((l) => `  ▸ ${l}`).join('\n') + `\n\n  ✦ ${pie}`;

export const bajarMedia = async (url: string, tope = 120 * 1024 * 1024, ms = 240000): Promise<Buffer> => {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(ms) });
    if (!res.ok) throw new Error('la descarga falló (' + res.status + ')');
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > tope) throw new Error('el archivo pasa de ' + Math.round(tope / 1048576) + ' MB');
    if (buf.length < 20000) throw new Error('llegó un archivo vacío');
    return buf;
};

export const linkDeAudio = (d: any): string | null =>
    d?.download?.proxyUrl || d?.download?.mp3ProxyUrl || d?.download?.url || null;

export const linkDeVideo = (d: any): string | null => d?.download?.url || null;

export const streamUrl = (id: string, tipo: 'audio' | 'video', calidad: string, engine = 'v1') =>
    `${BASE}/api/download/stream?id=${encodeURIComponent(id)}&type=${tipo}&quality=${encodeURIComponent(calidad)}&engine=${engine}`;

export const bajarStream = async (id: string, tipo: 'audio' | 'video', calidad: string, tope: number, ms = 300000, reintento = true): Promise<Buffer> => {
    const url = streamUrl(id, tipo, calidad, 'v1');
    let res: Response;
    try {
        res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(ms) });
    } catch (e: any) {
        if (!reintento) throw e;
        await esperar(3);
        return bajarStream(id, tipo, calidad, tope, ms, false);
    }
    if (!res.ok) {
        if (reintento && (res.status >= 500 || res.status === 429)) {
            await esperar(3);
            return bajarStream(id, tipo, calidad, tope, ms, false);
        }
        throw new Error('la descarga falló (' + res.status + ')');
    }
    const tipoMime = String(res.headers.get('content-type') || '');
    if (/text\/plain|application\/json/i.test(tipoMime)) throw new Error('la descarga falló (respuesta vacía)');
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > tope) throw new Error('el archivo pasa de ' + Math.round(tope / 1048576) + ' MB');
    if (buf.length < 20000) throw new Error('llegó un archivo vacío');
    return buf;
};
