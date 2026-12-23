import { yt, idDe, bajarStream, caja } from '../../lib/ytapi.ts';

const TOPE = 180 * 1024 * 1024;
const GURA = 'https://api-gura-test.onrender.com';

const buscar = async (consulta: string): Promise<string> => {
    const d = await yt('/api/search/video', { q: consulta, hl: 'es', gl: 'PE' });
    const r = (d.results || []).find((x: any) => x.videoId);
    if (!r) throw new Error('no encontré nada con esa búsqueda');
    return r.videoId;
};

const conseguir = async (id: string, calidad: string) => {
    try {
        const url = `${GURA}/download/ytmp4?${new URLSearchParams({ url: `https://youtu.be/${id}`, quality: `${calidad}p` })}`;
        const res0 = await fetch(url, { signal: AbortSignal.timeout(45000) });
        if (!res0.ok) throw new Error('gura HTTP ' + res0.status);
        const data: any = await res0.json();
        const r: any = data?.result || {};
        const link = r.url || r.formats?.[0]?.url;
        if (!link) throw new Error('gura no dio video');
        const res = await fetch(link, { signal: AbortSignal.timeout(300000) });
        if (!res.ok) throw new Error('gura descarga ' + res.status);
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length < 20000) throw new Error('gura mandó un archivo vacío');
        if (buf.length > TOPE) throw new Error('el archivo pasa de 180 MB');
        return { buf, det: { title: r.title, format: { quality: r.quality || `${calidad}p` } } as any, fuente: 'gura' };
    } catch (e: any) {
        console.log('[SARA] play2: gura falló, pruebo yt.apime:', String(e?.message || e).slice(0, 120));
    }
    const [meta, buf] = await Promise.all([
        yt('/api/download/v2', { id, type: 'video', quality: calidad }, 45000).catch(() => ({} as any)),
        bajarStream(id, 'video', calidad, TOPE, 300000)
    ]);
    return { buf, det: meta, fuente: 'yt.apime.cyou' };
};

export default {
    command: ['play2', 'playvideo', 'ytmp4', 'video'],
    description: 'Busca en YouTube y manda el video',
    category: 'download',
    run: async ({ sock, msg, chat, args, usedPrefix }: any) => {
        const p = usedPrefix || '.';
        const responder = (payload: any) => sock.sendMessage(chat, payload, { quoted: msg });
        const partes = String((args || []).join(' ') || '').trim().split(/\s+/).filter(Boolean);
        const calidad = (partes.find((x) => /^\d{3,4}p?$/.test(x)) || '720').replace('p', '');
        const consulta = partes.filter((x) => !/^\d{3,4}p?$/.test(x)).join(' ').trim();

        if (!consulta) {
            return responder({ text: caja('VIDEO', [
                `Uso › ${p}play2 <link o nombre> [calidad]`,
                `Ejemplo › ${p}play2 despacito 480`
            ]) });
        }

        try {
            const id = idDe(consulta) || (await buscar(consulta));
            const { buf, det, fuente } = await conseguir(id, calidad);

            if (process.env.SARA_TEST === '1') {
                return responder({ text: caja('VIDEO · OK', [
                    String(det?.title || 'video').toUpperCase(),
                    `${det?.format?.quality || calidad + 'p'} · ${(buf.length / 1048576).toFixed(1)} MB`
                ]) });
            }

            return responder({
                video: buf,
                mimetype: 'video/mp4',
                fileName: String(det?.title || 'video').replace(/[\\/:*?"<>|]/g, '').slice(0, 70) + '.mp4',
                caption: caja('VIDEO', [
                    String(det?.title || 'video').toUpperCase(),
                    `${det?.format?.quality || calidad + 'p'} · ${(buf.length / 1048576).toFixed(1)} MB`,
                    `vía ${fuente}`
                ])
            });
        } catch (e: any) {
            return responder({ text: caja('NO PUDE', [`› ${e?.message || 'algo salió mal'}`]) });
        }
    }
};
