const BASE = (process.env.GURA_API || 'https://api-gura-test.onrender.com/download/ytmp4').replace(/\/download\/.*$/, '');
const UA = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) SARA-BOT/1.0' };
const TOPE = 180 * 1024 * 1024;

const pedir = async (ruta: string, params: Record<string, string>): Promise<any> => {
    const url = `${BASE}${ruta}?${new URLSearchParams(params).toString()}`;
    let ultimo: any = null;
    for (let i = 0; i < 2; i++) {
        try {
            const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(45000) });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return await res.json();
        } catch (e: any) {
            ultimo = e;
        }
    }
    throw new Error('gura no respondió: ' + String(ultimo?.message || ultimo).slice(0, 60));
};

const bajar = async (url: string, ms: number) => {
    const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(ms) });
    if (!res.ok) throw new Error('gura: descarga falló (' + res.status + ')');
    const tam = Number(res.headers.get('content-length') || 0);
    if (tam > TOPE) throw new Error('el archivo pasa de 180 MB');
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > TOPE) throw new Error('el archivo pasa de 180 MB');
    if (buf.length < 20000) throw new Error('gura mandó un archivo vacío');
    return { buf, tipo: String(res.headers.get('content-type') || '') };
};

export const audioGura = async (videoUrl: string) => {
    const d = await pedir('/download/ytmp3', { url: videoUrl });
    const r = d?.result || {};
    const link = r.m4a || r.url || r.download;
    if (!link) throw new Error('gura no dio audio');
    const { buf, tipo } = await bajar(link, 150000);
    const mp3 = /mpeg/i.test(tipo);
    return {
        buf,
        mimetype: mp3 ? 'audio/mpeg' : 'audio/mp4',
        ext: mp3 ? '.mp3' : '.m4a',
        titulo: String(r.title || 'audio'),
        canal: String(r.channel || '—'),
        duracion: String(r.duration || '')
    };
};

export const videoGura = async (videoUrl: string, calidad: string) => {
    const d = await pedir('/download/ytmp4', { url: videoUrl, quality: `${calidad}p` });
    const r = d?.result || {};
    const link = r.url || r.formats?.[0]?.url;
    if (!link) throw new Error('gura no dio video');
    const { buf } = await bajar(link, 300000);
    return {
        buf,
        titulo: String(r.title || 'video'),
        calidad: String(r.quality || `${calidad}p`)
    };
};
