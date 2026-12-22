const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const GURA = 'https://api-gura-test.onrender.com/download/ytmp4';
const TOPE = 180 * 1024 * 1024;
const enc = (t: string) => encodeURIComponent(t);

const idDe = (e: string): string | null => {
    const m = String(e).match(/(?:v=|youtu\.be\/|shorts\/|live\/|embed\/)([\w-]{11})/) || String(e).match(/^([\w-]{11})$/);
    return m ? m[1] : null;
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

const bajar = async (url: string): Promise<Buffer> => {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(240000) });
    if (!res.ok) throw new Error('la descarga falló (' + res.status + ')');
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > TOPE) throw new Error('el video pasa de 180 MB');
    if (buf.length < 20000) throw new Error('llegó un archivo vacío');
    return buf;
};

export default {
    command: ['play2', 'playvideo', 'ytmp4', 'video'],
    description: 'Busca en YouTube y manda el video',
    category: 'download',
    run: async ({ sock, msg, chat, args, usedPrefix }: any) => {
        const p = usedPrefix || '.';
        const responder = (payload: any) => sock.sendMessage(chat, payload, { quoted: msg });
        const consulta = String((args || []).join(' ') || '').trim();

        if (!consulta) {
            return responder({ text: `《✧》 Usa: ${p}play2 <link o nombre> [720]\n> Ej: ${p}play2 coldplay - yellow 480` });
        }

        const altura = Number((consulta.match(/\b(144|240|360|480|720|1080|1440|2160)\b/) || [])[1] || 0);

        try {
            await sock.sendMessage(chat, { react: { text: '⏳', key: msg.key } }).catch(() => null);
            const limpio = consulta.replace(/\b(144|240|360|480|720|1080|1440|2160)p?\b/g, '').trim();
            const id = idDe(limpio) || (await buscar(limpio || consulta));

            const res = await fetch(GURA + '?url=' + enc('https://youtu.be/' + id), { signal: AbortSignal.timeout(45000) });
            if (!res.ok) throw new Error('la api respondió ' + res.status);
            const data: any = await res.json();
            const r = data?.result || {};
            const formatos: any[] = Array.isArray(r.formats) ? r.formats : [];
            const elegido = (altura ? formatos.find((f) => Number(f.height) === altura) : null)
                || formatos.find((f) => Number(f.height) === 720)
                || formatos.find((f) => Number(f.height) === 480)
                || formatos[0]
                || (r.url ? { url: r.url, quality: r.quality, height: 0 } : null);
            if (!elegido?.url) throw new Error('no hay video para ese link');

            const buf = await bajar(elegido.url);
            const titulo = String(r.title || 'video');
            const ficha =
`₍ᐢ..ᐢ₎ ּ ֶָ֢𖹭 . \`ᥡᦅ𝗎ƚ𝗎bᧉ 𝗉𝗅αᥡ\`

${titulo.toUpperCase()}

❀̫፝֟͜͡ ⁝⁝ cα𝗇αl: ${r.channel || '—'}

✿̫፝֟͜͡ ⁝⁝ cαlꪱdαd: ${elegido.quality || r.quality || '—'}

❀̫፝֟͜͡ ⁝⁝ 𝗉ᧉ𝗌ᦅ: ${(buf.length / 1048576).toFixed(1)} MB

✿̫፝֟͜͡ ⁝⁝ 𝗎ꭇ𝗅: https://youtu.be/${id}

𖹭 ֶָ֢ ᧉ𝗇vꪱα𝗇dᦅ vꪱdᧉᦅ...`;

            const foto = await fetch('https://i.ytimg.com/vi/' + id + '/hqdefault.jpg', { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(8000) })
                .then((x) => (x.ok ? x.arrayBuffer() : null)).then((b) => (b ? Buffer.from(b) : null)).catch(() => null);
            if (foto) await responder({ image: foto, caption: ficha });
            else await responder({ text: ficha });

            await responder({
                video: buf,
                mimetype: 'video/mp4',
                fileName: titulo.replace(/[\\/:*?"<>|]/g, '').slice(0, 70) + '.mp4',
                caption: ''
            });
            await sock.sendMessage(chat, { react: { text: '✅', key: msg.key } }).catch(() => null);
        } catch (e: any) {
            await sock.sendMessage(chat, { react: { text: '❌', key: msg.key } }).catch(() => null);
            return responder({ text: `《✧》 No pude con ese video.\n> ${String(e?.message || e).slice(0, 120)}` });
        }
    }
};
