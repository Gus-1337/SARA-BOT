const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const CLIENTE = { clientName: 'ANDROID_VR', clientVersion: '1.60.19', androidSdkVersion: 32, deviceModel: 'Quest 3', osName: 'Android', osVersion: '12', hl: 'es', gl: 'US' };
const TOPE = 48 * 1024 * 1024;

const enc = (t: string) => encodeURIComponent(t);

const caja = (titulo: string, lineas: string[], pie = 'SARA') =>
`╭─── ── ──────── ── ───╮
   ✦ ${titulo}
╰─── ── ──────── ── ───╯

` + lineas.filter(Boolean).map((l) => `  ▸ ${l}`).join('\n') + `\n\n  ✦ ${pie}`;

const abre = (n: number, dec = 1) => {
    const u = [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']] as const;
    for (const [v, s] of u) {
        if (n >= v) return (n / v).toFixed(dec) + s;
    }
    return String(n);
};

const durBonita = (s: number) => {
    if (!s) return '—';
    const m = Math.floor(s / 60), seg = Math.round(s % 60);
    if (m >= 60) return `${Math.floor(m / 60)}h ${m % 60}m ${seg}s`;
    return `${m}m ${seg}s`;
};

const ficha = (datos: { titulo: string; canal: string; dur: number; vistas: number; likes: number; url: string }) =>
`₍ᐢ..ᐢ₎ ּ ֶָ֢𖹭 . \`ᥡᦅ𝗎ƚ𝗎bᧉ 𝗉𝗅αᥡ\`

${datos.titulo}

❀̫፝֟͜͡ ⁝⁝ cα𝗇αl: ${datos.canal}

✿̫፝֟͜͡ ⁝⁝ d𝗎ꭇαcꪱó𝗇: ${durBonita(datos.dur)}

❀̫፝֟͜͡ ⁝⁝ vꪱ𝗌ƚα𝗌: ${datos.vistas ? abre(datos.vistas) : '—'}

✿̫፝֟͜͡ ⁝⁝ 𝗆ᧉ g𝗎𝗌ƚα: ${datos.likes ? abre(datos.likes) : '—'}

❀̫፝֟͜͡ ⁝⁝ 𝗎ꭇ𝗅: ${datos.url}

𖹭 ֶָ֢ dᧉ𝗌cαꭇgα𝗇dᦅ α𝗎dꪱᦅ...`;

const idDe = (e: string): string | null => {
    const m = String(e).match(/(?:v=|youtu\.be\/|shorts\/|live\/|embed\/)([\w-]{11})/) || String(e).match(/^([\w-]{11})$/);
    return m ? m[1] : null;
};

const aSegundos = (v: any): number => {
    if (typeof v === 'number') return v;
    const p = String(v || '').trim().split(':');
    if (!p.length || p.some((x) => !/^\d+$/.test(x))) return 0;
    return p.reduce((t, x) => t * 60 + Number(x), 0);
};

const mmss = (s: number) => (s ? Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0') : '—');

const pedirJson = async (url: string, ms = 25000) => {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(ms) });
    if (!res.ok) throw new Error('respondió ' + res.status);
    return res.json();
};

const extraerJson = (html: string, marca: string) => {
    const i = html.indexOf(marca);
    if (i < 0) return null;
    const ini = html.indexOf('{', i);
    let prof = 0, fin = -1, enCadena = false, escape = false;
    for (let k = ini; k < html.length; k++) {
        const c = html[k];
        if (escape) { escape = false; continue; }
        if (c === '\\') { escape = true; continue; }
        if (c === '"') enCadena = !enCadena;
        if (enCadena) continue;
        if (c === '{') prof++;
        else if (c === '}') { prof--; if (!prof) { fin = k + 1; break; } }
    }
    if (fin < 0) return null;
    try { return JSON.parse(html.slice(ini, fin)); } catch { return null; }
};

const buscar = async (consulta: string): Promise<string> => {
    const res = await fetch('https://www.youtube.com/results?hl=es&search_query=' + enc(consulta), {
        headers: { 'User-Agent': UA, 'Accept-Language': 'es-ES,es;q=0.9' },
        signal: AbortSignal.timeout(20000)
    });
    if (!res.ok) throw new Error('YouTube respondió ' + res.status);
    const id = ((await res.text()).match(/"videoId":"([\w-]{11})"/) || [])[1];
    if (!id) throw new Error('no encontré nada con esa búsqueda');
    return id;
};

const pagina = async (id: string) => {
    const res = await fetch('https://www.youtube.com/watch?v=' + id + '&hl=es', {
        headers: { 'User-Agent': UA, 'Accept-Language': 'es-ES,es;q=0.9' },
        signal: AbortSignal.timeout(20000)
    });
    if (!res.ok) throw new Error('no pude abrir el video (' + res.status + ')');
    const d = extraerJson(await res.text(), 'ytInitialPlayerResponse');
    if (!d) return { det: {} as any, formatos: [] as any[], estado: null };
    const fs = [...(d?.streamingData?.formats || []), ...(d?.streamingData?.adaptiveFormats || [])].filter((f: any) => f.url);
    const vd = d.videoDetails || {};
    return { det: vd, formatos: fs, estado: d?.playabilityStatus?.status || null };
};

const porApi = async (id: string) => {
    const res = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': UA },
        body: JSON.stringify({ context: { client: CLIENTE }, videoId: id, contentCheckOk: true, racyCheckOk: true }),
        signal: AbortSignal.timeout(15000)
    });
    const d: any = await res.json();
    const fs = [...(d?.streamingData?.formats || []), ...(d?.streamingData?.adaptiveFormats || [])].filter((f: any) => f.url);
    const vd = d?.videoDetails || {};
    return { det: vd, formatos: fs, estado: d?.playabilityStatus?.status || null };
};

const RESPALDOS = [
    {
        nombre: 'abztech',
        url: (id: string) => 'https://api-abztech.zone.id/download/ytmp3?url=' + enc('https://youtu.be/' + id),
        sacar: (d: any): any => ({ link: d.downloadUrl || d.url || d?.download?.downloadUrl, titulo: d.title, ext: '.mp3', calidad: d?.download?.format || 'mp3' })
    },
    {
        nombre: 'ryuzei',
        url: (id: string) => 'https://api.ryuzei.xyz/download/ytmp3/v2?url=' + enc('https://youtu.be/' + id),
        sacar: (d: any): any => ({ link: d?.data?.download, titulo: d?.data?.title, canal: d?.data?.author, dur: aSegundos(d?.data?.duration), ext: '.mp3', calidad: d?.data?.quality })
    },
    {
        nombre: 'delirius',
        url: (id: string) => 'https://api.delirius.online/download/ytmp3?url=' + enc('https://youtu.be/' + id),
        sacar: (d: any): any => ({ link: d?.data?.download || d?.data?.url, titulo: d?.data?.title, ext: '.mp3', calidad: 'mp3' })
    }
];

const revisar = (buf: Buffer) => {
    if (buf.length > TOPE) throw new Error('el audio pasa de ' + Math.round(TOPE / 1048576) + ' MB');
    if (buf.length < 20000) throw new Error('llegó un archivo vacío');
    return buf;
};

const rango = async (url: string, desde: number, hasta: number, intentos = 3): Promise<{ sigue: boolean; buf: Buffer }> => {
    for (let i = 1; i <= intentos; i++) {
        try {
            const res = await fetch(url, {
                headers: { 'User-Agent': UA, Range: 'bytes=' + desde + '-' + hasta },
                signal: AbortSignal.timeout(60000)
            });
            if (res.status === 206) return { sigue: true, buf: Buffer.from(await res.arrayBuffer()) };
            if (res.status === 200) return { sigue: false, buf: Buffer.from(await res.arrayBuffer()) };
            throw new Error('la descarga falló (' + res.status + ')');
        } catch (e) {
            if (i === intentos) throw e;
        }
    }
    throw new Error('la descarga falló');
};

const bajar = async (url: string): Promise<Buffer> => {
    let total = 0;
    try {
        const sonda = await fetch(url, { headers: { 'User-Agent': UA, Range: 'bytes=0-0' }, signal: AbortSignal.timeout(25000) });
        if (sonda.status === 200) return revisar(Buffer.from(await sonda.arrayBuffer()));
        const cr = sonda.headers.get('content-range');
        if (cr) total = Number(String(cr).split('/')[1]) || 0;
    } catch {}

    if (!total) {
        const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(180000) });
        if (!res.ok) throw new Error('la descarga falló (' + res.status + ')');
        return revisar(Buffer.from(await res.arrayBuffer()));
    }
    if (total > TOPE) throw new Error('el archivo pasa de ' + Math.round(TOPE / 1048576) + ' MB, probá algo más corto');

    const trozos = Math.min(8, Math.max(2, Math.ceil(total / (4 * 1048576))));
    const tam = Math.ceil(total / trozos);
    const partes = await Promise.all(
        Array.from({ length: trozos }, (_, i) => rango(url, i * tam, Math.min(total - 1, (i + 1) * tam - 1)))
    );
    if (partes.some((p) => !p.sigue)) return revisar(partes[0].buf);
    return revisar(Buffer.concat(partes.map((p) => p.buf)));
};

const datosDeHtml = async (id: string): Promise<{ vistas: number; likes: number }> => {
    try {
        const res = await fetch('https://www.youtube.com/watch?v=' + id + '&hl=es', {
            headers: { 'User-Agent': UA, 'Accept-Language': 'es-ES,es;q=0.9' },
            signal: AbortSignal.timeout(15000)
        });
        if (!res.ok) return { vistas: 0, likes: 0 };
        const html = await res.text();
        const mv = html.match(/"viewCount":"(\d+)"/) || html.match(/"viewCount":(\d+)/);
        const ml = html.match(/"likeCount":"(\d+)"/) || html.match(/"likeCount":(\d+)/) || html.match(/like this video along with ([\d.,]+)/i);
        return {
            vistas: mv ? Number(mv[1]) || 0 : 0,
            likes: ml ? Number(String(ml[1]).replace(/[.,]/g, '')) || 0 : 0
        };
    } catch {
        return { vistas: 0, likes: 0 };
    }
};

const miniatura = async (id: string): Promise<Buffer | null> => {
    for (const nombre of ['hqdefault', 'mqdefault']) {
        try {
            const res = await fetch('https://i.ytimg.com/vi/' + id + '/' + nombre + '.jpg', {
                headers: { 'User-Agent': UA },
                signal: AbortSignal.timeout(8000)
            });
            if (res.ok) return Buffer.from(await res.arrayBuffer());
        } catch {}
    }
    return null;
};

const elegirAudio = (formatos: any[]) => {
    const m4a = formatos.filter((f) => (f.mimeType || '').startsWith('audio/mp4')).sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))[0];
    if (m4a) return m4a;
    return formatos.filter((f) => (f.mimeType || '').startsWith('audio/')).sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))[0] || null;
};

const conseguir = async (id: string) => {
    let det: any = {};
    let motivo = 'YouTube no entregó el enlace de descarga';

    for (const intento of [porApi, pagina]) {
        try {
            const r: any = await intento(id);
            det = r.det?.title ? r.det : det;
            const audio = elegirAudio(r.formatos);
            if (audio) {
                const buf = await bajar(audio.url);
                const ext = (audio.mimeType || '').includes('webm') ? '.webm' : '.m4a';
                return { buf, ext, det, fuente: 'YouTube', calidad: Math.round((audio.bitrate || 0) / 1000) + ' kbps' };
            }
            if (r.estado === 'LOGIN_REQUIRED') motivo = 'YouTube pidió iniciar sesión desde esta IP';
        } catch (e: any) {
            motivo = e?.message || motivo;
        }
    }

    for (const r of RESPALDOS) {
        try {
            const d = await pedirJson(r.url(id));
            const dato = r.sacar(d);
            if (!dato?.link) continue;
            const buf = await bajar(dato.link);
            return {
                buf,
                ext: dato.ext,
                det: { title: det.title || dato.titulo, author: det.author || dato.canal, lengthSeconds: det.lengthSeconds || dato.dur },
                fuente: r.nombre,
                calidad: dato.calidad || 'mp3'
            };
        } catch {}
    }

    throw new Error(motivo + ' (y los respaldos tampoco contestaron)');
};

export default {
    command: ['play', 'playaudio', 'musica'],
    description: 'Busca en YouTube y manda el audio',
    category: 'download',
    run: async ({ sock, msg, chat, args, usedPrefix }: any) => {
        const p = usedPrefix || '.';
        const responder = (payload: any) => sock.sendMessage(chat, payload, { quoted: msg });
        const consulta = String((args || []).join(' ') || '').trim();

        if (!consulta) {
            return responder({ text: caja('PLAY', [
                `Uso › ${p}play <link o nombre>`,
                `Ejemplo › ${p}play coldplay - yellow`
            ]) });
        }

        try {
            const id = idDe(consulta) || (await buscar(consulta));
            const { buf, ext, det, fuente, calidad } = await conseguir(id);
            const titulo = String(det?.title || 'audio').toUpperCase();
            const canal = det?.author || '—';
            const dur = mmss(aSegundos(det?.lengthSeconds));

            if (process.env.SARA_TEST === '1') {
                return responder({ text: caja('PLAY · OK', [
                    titulo,
                    `👤 ${canal} · ⏱️ ${dur}`,
                    `🎧 ${calidad} · 📦 ${(buf.length / 1048576).toFixed(1)} MB`,
                    `vía ${fuente}`
                ]) });
            }

            const html = await datosDeHtml(id);
            const texto = ficha({
                titulo,
                canal,
                dur: aSegundos(det?.lengthSeconds),
                vistas: html.vistas,
                likes: html.likes,
                url: 'https://youtu.be/' + id
            });
            const foto = await miniatura(id);
            if (foto) await responder({ image: foto, caption: texto });
            else await responder({ text: texto });

            return responder({
                audio: buf,
                mimetype: ext === '.webm' ? 'audio/webm' : (ext === '.mp3' ? 'audio/mpeg' : 'audio/mp4'),
                fileName: titulo.replace(/[\\/:*?"<>|]/g, '').slice(0, 70) + ext,
                ptt: false
            });
        } catch (e: any) {
            return responder({ text: caja('NO PUDE', [`› ${e?.message || 'algo salió mal'}`]) });
        }
    }
};
