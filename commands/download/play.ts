import { yt, idDe, abre, durBonita, bajarMedia, bajarStream, caja } from '../../lib/ytapi.ts';
import { asegurarFfmpeg, correrPipe } from '../../lib/ffmpeg.ts';

const aMp3 = async (buf: Buffer): Promise<Buffer | null> => {
    try {
        if (!(await asegurarFfmpeg())) return null;
        const r = await correrPipe(['-hide_banner', '-loglevel', 'error', '-i', 'pipe:0', '-vn', '-c:a', 'libmp3lame', '-b:a', '128k', '-f', 'mp3', 'pipe:1'], buf, 120000);
        return r.salida.length > 20000 ? r.salida : null;
    } catch {
        return null;
    }
};

const GURA = 'https://api-gura-test.onrender.com';

const gura = async (ruta: string, params: Record<string, string>): Promise<any> => {
    const url = `${GURA}${ruta}?${new URLSearchParams(params).toString()}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(45000) });
    if (!res.ok) throw new Error('gura HTTP ' + res.status);
    return res.json();
};

const aSegundos = (v: any): number => {
    if (typeof v === 'number') return v;
    const t = Number(String(v || '').replace(/[^\d]/g, ''));
    return Number.isFinite(t) ? t : 0;
};

const mmss = (s: number) => (s ? Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0') : '—');

const segDeTexto = (v: string): number => {
    const p = String(v || '').trim().split(':');
    if (!p.length || p.some((x) => !/^\d+$/.test(x))) return 0;
    return p.reduce((t, x) => t * 60 + Number(x), 0);
};

const buscar = async (consulta: string): Promise<{ id: string; video: any }> => {
    const d = await yt('/api/search/video', { q: consulta, hl: 'es', gl: 'PE' });
    const r = (d.results || []).find((x: any) => x.videoId);
    if (!r) throw new Error('no encontré nada con esa búsqueda');
    return { id: r.videoId, video: r };
};

const conseguir = async (id: string) => {
    try {
        const d = await gura('/download/ytmp3', { url: `https://youtu.be/${id}` });
        const r = d?.result || {};
        const link = r.url || r.m4a;
        if (!link) throw new Error('gura no dio audio');
        const res = await fetch(link, { signal: AbortSignal.timeout(150000) });
        if (!res.ok) throw new Error('gura descarga ' + res.status);
        const crudo = Buffer.from(await res.arrayBuffer());
        if (crudo.length < 20000) throw new Error('gura mandó un archivo vacío');
        const mp3 = await aMp3(crudo);
        return {
            buf: mp3 || crudo,
            mimetype: mp3 ? 'audio/mpeg' : 'audio/mp4',
            ext: mp3 ? '.mp3' : '.m4a',
            det: { title: r.title, author: r.channel, lengthSeconds: 0 } as any,
            fuente: 'gura',
            calidad: mp3 ? '128 kbps' : 'audio'
        };
    } catch (e: any) {
        console.log('[SARA] play: gura falló, pruebo yt.apime:', String(e?.message || e).slice(0, 120));
    }

    const [meta, buf] = await Promise.all([
        yt('/api/download/v2', { id, type: 'audio', quality: 128 }, 40000).catch(() => ({} as any)),
        bajarStream(id, 'audio', '128', 48 * 1024 * 1024, 180000)
    ]);
    const mp3 = await aMp3(buf);
    return {
        buf: mp3 || buf,
        mimetype: mp3 ? 'audio/mpeg' : 'audio/webm',
        ext: mp3 ? '.mp3' : '.webm',
        det: { title: meta?.title, author: meta?.author, lengthSeconds: meta?.durationSeconds },
        fuente: 'yt.apime.cyou',
        calidad: meta?.format?.bitrateKbps ? meta.format.bitrateKbps + ' kbps' : 'audio'
    };
};

const reaccion = (sock: any, msg: any, emoji: string) => sock.sendMessage(msg.key.remoteJid, { react: { text: emoji, key: msg.key } }).catch(() => null);

const fichaDatos = async (id: string) => {
    try {
        const d = await yt('/api/video', { id });
        const v = d.video || {};
        return {
            titulo: String(v.title || 'audio'),
            canal: v?.channel?.name || v?.author || '—',
            dur: Number(v?.lengthSeconds || v?.durationSeconds || segDeTexto(v?.duration) || 0),
            vistas: Number(v?.viewCount || 0),
            likes: Number(v?.likes || 0),
            url: 'https://youtu.be/' + id
        };
    } catch {
        return null;
    }
};

export default {
    command: ['play', 'playaudio', 'musica'],
    description: 'Busca en YouTube y manda el audio',
    category: 'download',
    reaccion: true,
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

        await reaccion(sock, msg, '⏳');
        try {
            const directo = idDe(consulta);
            const res = directo ? { id: directo, video: null } : await buscar(consulta);
            const id = res.id;
            const audio = await conseguir(id);

            if (process.env.SARA_TEST === '1') {
                return responder({ text: caja('PLAY · OK', [
                    String(audio.det?.title || 'audio').toUpperCase(),
                    `vía ${audio.fuente} · ${audio.calidad} · ${(audio.buf.length / 1048576).toFixed(1)} MB`
                ]) });
            }

            const ficha = await fichaDatos(id);
            const datos = ficha ? { ...ficha, dur: ficha.dur || Number(audio.det?.lengthSeconds || 0) } : {
                titulo: String(res.video?.title || audio.det?.title || 'audio'),
                canal: res.video?.author?.name || audio.det?.author || '—',
                dur: Number(res.video?.durationSeconds || audio.det?.lengthSeconds || 0),
                vistas: Number(res.video?.viewCount || 0),
                likes: 0,
                url: 'https://youtu.be/' + id
            };

            const texto = fichaPlay({
                titulo: datos.titulo.toUpperCase(),
                canal: datos.canal,
                dur: datos.dur,
                vistas: datos.vistas,
                likes: datos.likes,
                url: datos.url
            });

            let foto: Buffer | null = null;
            const mini = res.video?.thumbnail || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
            try {
                foto = await bajarMedia(mini, 8 * 1024 * 1024, 12000);
            } catch { foto = null; }

            try {
                if (foto) await responder({ image: foto, caption: texto });
                else await responder({ text: texto });
            } catch {
                await responder({ text: texto }).catch(() => null);
            }

            await responder({
                audio: audio.buf,
                mimetype: audio.mimetype,
                fileName: String(datos.titulo).replace(/[\\/:*?"<>|]/g, '').slice(0, 70) + audio.ext,
                ptt: false
            });
            await reaccion(sock, msg, '✅');
            return;
        } catch (e: any) {
            await reaccion(sock, msg, '❌');
            return responder({ text: caja('NO PUDE', [`› ${e?.message || 'algo salió mal'}`]) });
        }
    }
};

const fichaPlay = (datos: { titulo: string; canal: string; dur: number; vistas: number; likes: number; url: string }) =>
`₍ᐢ..ᐢ₎ ּ ֶָ֢𖹭 . \`ᥡᦅ𝗎ƚ𝗎bᧉ 𝗉𝗅αᥡ\`

${datos.titulo}

❀̫፝֟͜͡ ⁝⁝ cα𝗇αl: ${datos.canal}

✿̫፝֟͜͡ ⁝⁝ d𝗎ꭇαcꪱó𝗇: ${durBonita(datos.dur)}

❀̫፝֟͜͡ ⁝⁝ vꪱ𝗌ƚα𝗌: ${datos.vistas ? abre(datos.vistas) : '—'}

✿̫፝֟͜͡ ⁝⁝ 𝗆ᧉ g𝗎𝗌ƚα: ${datos.likes ? abre(datos.likes) : '—'}

❀̫፝֟͜͡ ⁝⁝ 𝗎ꭇ𝗅: ${datos.url}

𖹭 ֶָ֢ dᧉ𝗌cαꭇgα𝗇dᦅ α𝗎dꪱᦅ...`;
