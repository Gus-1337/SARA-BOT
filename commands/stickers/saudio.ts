import * as Baileys from '@whiskeysockets/baileys';
import { prepareWAMessageMedia, downloadMediaMessage, downloadContentFromMessage } from '@whiskeysockets/baileys';

const proto: any = (Baileys as any).proto;
import { randomBytes } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { webpDeBuffer, conExif, sondearBuffer } from '../../lib/sticker.ts';
import { modificarProto } from '../../lib/audio-sticker-proto.ts';
import { asegurarFfmpeg, correrPipe, carpetaTmp } from '../../lib/ffmpeg.ts';
import { config } from '../../config.ts';

const DURACION_AUDIO = 25;
const TOPE_STICKER = 950 * 1024;
const SEGUNDOS_SESION = 60;
const SONDEO = ['-probesize', '5M', '-analyzeduration', '5M'];

const sesiones = new Map<string, any>();
let protoListo = false;

const asegurarModificado = async () => {
    if (proto) modificarProto(proto);
    if (protoListo) return;
    for (const paquete of ['@whiskeysockets/baileys', 'baileys']) {
        try {
            const modulo: any = await import(paquete);
            if (modulo?.proto) modificarProto(modulo.proto);
            if (modulo?.default?.proto) modificarProto(modulo.default.proto);
        } catch {}
    }
    protoListo = true;
};

const desenvolver = (m: any) => {
    let actual = m?.message || {};
    for (let i = 0; i < 6; i++) {
        const siguiente =
            actual.ephemeralMessage?.message ||
            actual.viewOnceMessage?.message ||
            actual.viewOnceMessageV2?.message ||
            actual.viewOnceMessageV2Extension?.message ||
            actual.documentWithCaptionMessage?.message ||
            actual.editedMessage?.message;
        if (!siguiente) break;
        actual = siguiente;
    }
    return actual;
};

type Info = {
    kind: 'image' | 'video' | 'sticker' | 'audio' | null;
    obj: any;
    nodo: any;
    seconds: number;
    mime: string;
};

const detectar = (nodo: any): Info => {
    const cont = desenvolver(nodo);
    const imagen = cont.imageMessage;
    const video = cont.videoMessage;
    const sticker = cont.stickerMessage;
    const audio = cont.audioMessage;
    const doc = cont.documentMessage;
    const mimeDoc = String(doc?.mimetype || '').toLowerCase();

    if (imagen) return { kind: 'image', obj: imagen, nodo, seconds: 0, mime: String(imagen.mimetype || 'image/jpeg') };
    if (video) return { kind: 'video', obj: video, nodo, seconds: Number(video.seconds || 0), mime: String(video.mimetype || 'video/mp4') };
    if (sticker) return { kind: 'sticker', obj: sticker, nodo, seconds: 0, mime: 'image/webp' };
    if (audio) return { kind: 'audio', obj: audio, nodo, seconds: Number(audio.seconds || 0), mime: String(audio.mimetype || 'audio/mpeg') };
    if (doc && /^image\//.test(mimeDoc)) return { kind: 'image', obj: doc, nodo, seconds: 0, mime: mimeDoc };
    if (doc && /^video\//.test(mimeDoc)) return { kind: 'video', obj: doc, nodo, seconds: 0, mime: mimeDoc };
    if (doc && /^(audio|application\/ogg)/.test(mimeDoc)) return { kind: 'audio', obj: doc, nodo, seconds: 0, mime: mimeDoc };
    return { kind: null, obj: null, nodo: null, seconds: 0, mime: '' };
};

const citadoDe = (m: any) => {
    const lista: any[] = Object.values(m?.message || {});
    const ctx: any = m?.message?.extendedTextMessage?.contextInfo
        || m?.message?.imageMessage?.contextInfo
        || m?.message?.videoMessage?.contextInfo
        || m?.message?.audioMessage?.contextInfo
        || lista.find((v: any) => v?.contextInfo)?.contextInfo;
    if (!ctx?.quotedMessage) return null;
    return {
        key: { remoteJid: m?.key?.remoteJid, id: ctx.stanzaId, participant: ctx.participant },
        message: ctx.quotedMessage
    };
};

const loggerMudo: any = { info: () => {}, error: () => {}, warn: () => {}, debug: () => {}, child: () => loggerMudo };

const bajar = async (info: Info, sock: any): Promise<Buffer> => {
    const esperado = Number(info.obj?.fileLength || 0);
    let mejor: Buffer | null = null;
    const guardar = (posible: any) => {
        const buf = Buffer.isBuffer(posible) ? posible : null;
        if (!buf || !buf.length) return false;
        if (!mejor || buf.length > mejor.length) mejor = buf;
        return !esperado || buf.length >= esperado * 0.98;
    };

    const tipoCanal = info.kind === 'sticker' ? 'sticker' : info.kind === 'image' ? 'image' : info.kind === 'video' ? 'video' : 'audio';
    try {
        if (info.obj?.mediaKey || info.obj?.directPath || info.obj?.url) {
            const flujo: any = await downloadContentFromMessage(info.obj, tipoCanal as any);
            const trozos: Buffer[] = [];
            for await (const t of flujo) trozos.push(t);
            if (guardar(Buffer.concat(trozos))) return mejor!;
        }
    } catch {}

    try {
        const buf: any = await downloadMediaMessage(info.nodo, 'buffer', {}, {
            logger: loggerMudo,
            reuploadRequest: sock?.updateMediaMessage
        });
        if (guardar(buf)) return mejor!;
    } catch {}

    if (!mejor) throw new Error('No pude bajar el archivo.');
    return mejor;
};

const oggDeBuffer = async (buffer: Buffer, segundos: number) => {
    await asegurarFfmpeg();
    const args = (corte: number) => [
        '-hide_banner', '-loglevel', 'error', '-threads', '1', ...SONDEO, '-i', 'pipe:0',
        '-vn', '-map', '0:a:0', '-t', String(DURACION_AUDIO),
        '-ac', '1', '-ar', '48000', '-c:a', 'libopus', '-b:a', '64k', '-vbr', 'on',
        '-application', 'audio',
        '-af', `afade=t=in:st=0:d=0.02,afade=t=out:st=${Math.max(0.2, corte - 0.12).toFixed(2)}:d=0.12`,
        '-avoid_negative_ts', 'make_zero', '-f', 'ogg', 'pipe:1'
    ];
    const r = await correrPipe(args(segundos || DURACION_AUDIO), buffer, 60000).catch(() => ({ salida: Buffer.alloc(0), stderr: '' }));
    if (r.salida.length > 400) return { ogg: r.salida, segundos: duracionDe(r.stderr) || segundos };

    const wav = await correrPipe([
        '-hide_banner', '-loglevel', 'error', '-threads', '1', ...SONDEO, '-i', 'pipe:0',
        '-vn', '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s16le', '-t', String(DURACION_AUDIO), '-f', 'wav', 'pipe:1'
    ], buffer, 60000).catch(() => ({ salida: Buffer.alloc(0), stderr: '' }));

    if (wav.salida.length > 2000) {
        const dur = Math.max(0, (wav.salida.length - 44) / (48000 * 2));
        const r2 = await correrPipe(args(dur), wav.salida, 60000).catch(() => ({ salida: Buffer.alloc(0), stderr: '' }));
        if (r2.salida.length > 400) return { ogg: r2.salida, segundos: duracionDe(r2.stderr) || dur };
    }
    throw new Error('SIN_AUDIO');
};

const duracionDe = (texto: string): number => {
    const m = [...String(texto || '').matchAll(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g)];
    if (!m.length) return 0;
    const u = m[m.length - 1];
    const s = Number(u[1]) * 3600 + Number(u[2]) * 60 + Number(u[3]);
    return Number.isFinite(s) ? s : 0;
};

const formaDeOnda = (base: Buffer | null, largo = 64): Buffer => {
    const forma = Buffer.alloc(largo);
    for (let i = 0; i < largo; i++) {
        const b = base && base.length ? base[(i * 19 + 7) % base.length] : i * 11;
        forma[i] = 18 + (b % 76);
    }
    return forma;
};

const mensajeAudio = async (sock: any, ogg: Buffer, segundos: number) => {
    const { audioMessage } = await prepareWAMessageMedia(
        { audio: ogg, mimetype: 'audio/ogg; codecs=opus', ptt: false } as any,
        { upload: sock.waUploadToServer }
    );
    const total = Math.max(1, Math.min(DURACION_AUDIO, Math.round(segundos > 0 ? segundos : 5)));
    (audioMessage as any).seconds = total;
    (audioMessage as any).ptt = false;
    (audioMessage as any).mimetype = 'audio/ogg; codecs=opus';
    if (!(audioMessage as any).waveform?.length) (audioMessage as any).waveform = formaDeOnda(ogg);
    return audioMessage;
};

const prepararSticker = async (sock: any, buffer: Buffer, animado: boolean) => {
    await asegurarModificado();
    const preparado: any = await prepareWAMessageMedia(
        { sticker: buffer, isAnimated: animado } as any,
        { upload: sock.waUploadToServer }
    );
    const sm = preparado.stickerMessage;
    sm.isAnimated = Boolean(animado);
    sm.width = 512;
    sm.height = 512;
    sm.mimetype = 'image/webp';
    return sm;
};

const esAnimado = (buffer: Buffer) => {
    if (!Buffer.isBuffer(buffer) || buffer.length < 22) return false;
    if (buffer.toString('ascii', 12, 16) === 'VP8X' && (buffer[20] & 0x02) !== 0) return true;
    return buffer.includes(Buffer.from('ANIM'));
};

const enviarConAudio = async (sock: any, chat: string, sticker: Buffer, animado: boolean, audio: any, listo?: Promise<any> | null) => {
    let sm: any = null;
    try {
        sm = listo ? await listo : await prepararSticker(sock, sticker, animado);
    } catch {
        sm = await prepararSticker(sock, sticker, animado).catch(() => null);
    }
    if (!sm) {
        await sock.sendMessage(chat, { sticker, mimetype: 'image/webp' }).catch(() => null);
        return false;
    }
    sm.audioMessage = audio;
    try {
        await sock.relayMessage(chat, {
            stickerMessage: sm,
            messageContextInfo: { messageSecret: randomBytes(32) }
        }, {});
        return true;
    } catch {
        await sock.sendMessage(chat, { sticker, mimetype: 'image/webp' }).catch(() => null);
        return false;
    }
};

const reaccionar = async (sock: any, chat: string, msg: any, emoji: string) => {
    try { await sock.sendMessage(chat, { react: { text: emoji, key: msg.key } }); } catch {}
};

const claveDe = (chat: string, sender: string) => `${chat}:${sender}`;

const cerrarSesion = (clave: string) => {
    const s = sesiones.get(clave);
    if (s?.timer) clearTimeout(s.timer);
    sesiones.delete(clave);
};

const esVisual = (i: Info) => i.kind === 'image' || i.kind === 'video' || i.kind === 'sticker';

const emparejar = async (ctx: any, stickerBuffer: Buffer, animado: boolean, audioBuffer: Buffer, segundos: number) => {
    const { sock, msg, chat, sender } = ctx;
    const clave = claveDe(chat, sender);
    await reaccionar(sock, chat, msg, '⏳');
    try {
        const { ogg, segundos: dur } = await oggDeBuffer(audioBuffer, segundos);
        const [mensaje, listo] = await Promise.all([
            mensajeAudio(sock, ogg, dur),
            prepararSticker(sock, stickerBuffer, animado).catch(() => null)
        ]);
        const ok = await enviarConAudio(sock, chat, stickerBuffer, animado, mensaje, listo as any);
        cerrarSesion(clave);
        await reaccionar(sock, chat, msg, ok ? '✅' : '⚠️');
        if (!ok) {
            await sock.sendMessage(chat, { text: '⚠️ Mandé el sticker sin sonido: WhatsApp rechazó el envío.' }, { quoted: msg });
        }
    } catch (e: any) {
        await reaccionar(sock, chat, msg, '❌');
        const detalle = String(e?.message || e);
        await sock.sendMessage(chat, {
            text: detalle === 'SIN_AUDIO' ? '⚠️ Ese audio no se puede leer.' : '⚠️ No pude armar el sticker.'
        }, { quoted: msg });
    }
};

export default {
    command: ['saudio', 'stickerconaudio', 'audiosticker', 's2'],
    description: 'Sticker con sonido: foto, video o sticker + audio',
    category: 'stickers',
    run: async ({ sock, msg, chat, sender, reply, args }: any) => {
        const clave = claveDe(chat, sender);
        const sesion = sesiones.get(clave);
        const texto = String((args || []).join(' ') || '').trim();

        if (/^(cancelar|cancel|stop|no)$/i.test(texto)) {
            if (!sesion) return reply('⚠️ No hay ninguna sesión abierta.');
            cerrarSesion(clave);
            await reaccionar(sock, chat, msg, '✅');
            return reply('✅ Listo, cancelé la sesión.');
        }

        const packPropio = /^(.+?)\|(.+)$/.exec(texto);
        const packname = packPropio?.[1]?.trim() || config.botName;
        const author = packPropio?.[2]?.trim() || String(msg?.pushName || config.devName).trim();

        const infoPropia = detectar(msg);
        const citado = citadoDe(msg);
        const infoCitada = citado ? detectar(citado) : { kind: null, obj: null, nodo: null, seconds: 0, mime: '' };

        const visualPropio = esVisual(infoPropia);
        const visualCitado = esVisual(infoCitada);
        const audioPropio = infoPropia.kind === 'audio';
        const audioCitado = infoCitada.kind === 'audio';

        if (sesion && !sesion.processing && !visualPropio && (audioPropio || audioCitado)) {
            const info = audioPropio ? infoPropia : infoCitada;
            sesion.processing = true;
            const buffer = await bajar(info, sock).catch(() => null);
            if (!buffer) {
                sesion.processing = false;
                return reply('❌ No pude bajar el audio.');
            }
            return emparejar({ sock, msg, chat, sender }, sesion.stickerBuffer, sesion.animado, buffer, info.seconds);
        }

        if (!visualPropio && !visualCitado && !audioPropio && !audioCitado) {
            if (sesion) {
                const quedan = Math.max(1, Math.ceil((sesion.expiresAt - Date.now()) / 1000));
                return reply(`⏳ Faltan ${quedan} s. Mandá el audio.`);
            }
            return reply(`《✧》 Mandá una foto o video con el comando y después el audio.`);
        }

        if (!visualPropio && !visualCitado) {
            return reply('⚠️ Primero la foto o el video.');
        }

        await reaccionar(sock, chat, msg, '⏳');

        const infoVisual = visualPropio ? infoPropia : infoCitada;
        const esVideo = infoVisual.kind === 'video';
        const bufferVisual = await bajar(infoVisual, sock).catch(() => null);
        if (!bufferVisual) {
            await reaccionar(sock, chat, msg, '❌');
            return reply('❌ No pude bajar la imagen o el video.');
        }

        let stickerBuffer: Buffer;
        try {
            stickerBuffer = await webpDeBuffer(bufferVisual, esVideo, packname, author);
        } catch {
            await reaccionar(sock, chat, msg, '❌');
            return reply('❌ No pude convertirlo en sticker.');
        }

        const sonda = await sondearBuffer(bufferVisual).catch(() => ({ audio: false, video: esVideo, segundos: 0 }));

        if (audioPropio || audioCitado) {
            const infoAudio = audioPropio ? infoPropia : infoCitada;
            const bufferAudio = await bajar(infoAudio, sock).catch(() => null);
            if (!bufferAudio) {
                await reaccionar(sock, chat, msg, '❌');
                return reply('❌ No pude bajar el audio.');
            }
            return emparejar({ sock, msg, chat, sender }, stickerBuffer, esAnimado(stickerBuffer), bufferAudio, infoAudio.seconds || sonda.segundos);
        }

        if (esVideo && sonda.audio) {
            return emparejar({ sock, msg, chat, sender }, stickerBuffer, esAnimado(stickerBuffer), bufferVisual, sonda.segundos);
        }

        if (esVideo && !sonda.audio) {
            await sock.sendMessage(chat, { sticker: stickerBuffer, mimetype: 'image/webp' }, { quoted: msg }).catch(() => null);
            await reaccionar(sock, chat, msg, '✅');
            return reply('⚠️ Ese video no tiene sonido.');
        }

        cerrarSesion(clave);
        const timer = setTimeout(() => {
            if (!sesiones.has(clave)) return;
            sesiones.delete(clave);
            sock.sendMessage(chat, { text: '⏰ Se acabó el tiempo.' }, { quoted: msg }).catch(() => {});
        }, SEGUNDOS_SESION * 1000);
        sesiones.set(clave, {
            stickerBuffer,
            animado: esAnimado(stickerBuffer),
            expiresAt: Date.now() + SEGUNDOS_SESION * 1000,
            processing: false,
            timer
        });
        await reaccionar(sock, chat, msg, '✅');
        return reply(`✦ Imagen lista. Mandá el audio ahora (${SEGUNDOS_SESION} s).`);
    }
};
