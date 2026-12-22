import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { webpDeBuffer } from '../../lib/sticker.ts';
import { config } from '../../config.ts';
import { leerMeta } from '../../lib/meta.ts';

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

type Media = { tipo: 'image' | 'video' | 'sticker' | 'document' | null; nodo: any; obj: any; esVideo: boolean };

const detectar = (nodo: any): Media => {
    const cont = desenvolver(nodo);
    const imagen = cont.imageMessage;
    const video = cont.videoMessage;
    const sticker = cont.stickerMessage;
    const documento = cont.documentMessage;
    const mime = String(documento?.mimetype || '').toLowerCase();

    if (imagen) return { tipo: 'image', nodo, obj: imagen, esVideo: false };
    if (video) return { tipo: 'video', nodo, obj: video, esVideo: true };
    if (sticker) return { tipo: 'sticker', nodo, obj: sticker, esVideo: false };
    if (documento && /^image\//.test(mime)) return { tipo: 'document', nodo, obj: documento, esVideo: false };
    if (documento && /^video\//.test(mime)) return { tipo: 'document', nodo, obj: documento, esVideo: true };
    return { tipo: null, nodo: null, obj: null, esVideo: false };
};

const citadoDe = (m: any) => {
    const lista: any[] = Object.values(m?.message || {});
    const ctx: any = m?.message?.extendedTextMessage?.contextInfo
        || m?.message?.imageMessage?.contextInfo
        || m?.message?.videoMessage?.contextInfo
        || lista.find((v: any) => v?.contextInfo)?.contextInfo;
    if (!ctx?.quotedMessage) return null;
    return {
        key: { remoteJid: m?.key?.remoteJid, id: ctx.stanzaId, participant: ctx.participant },
        message: ctx.quotedMessage
    };
};

const descargar = async (media: Media, sock: any): Promise<Buffer> => {
    const buf: any = await downloadMediaMessage(media.nodo, 'buffer', {}, {
        logger: { info: () => {}, error: () => {}, warn: () => {}, debug: () => {}, child: () => ({}) } as any,
        reuploadRequest: sock?.updateMediaMessage
    });
    if (!buf?.length) throw new Error('no se pudo descargar');
    return Buffer.from(buf);
};

export default {
    command: ['sticker', 's', 'stiker'],
    description: 'Convierte una imagen o video en sticker',
    category: 'stickers',
    run: async ({ sock, msg, chat, args, reply, pushName, usedPrefix, sender }: any) => {
        const propio = String((args || []).join(' ') || '').trim();
        const partes = /^(.+?)\|(.+)$/.exec(propio);
        const meta = leerMeta(sender);
        const packname = partes?.[1]?.trim() || meta.pack || config.botName;
        const author = partes?.[2]?.trim() || meta.author || String(pushName || config.devName).trim();

        const media = detectar(msg);
        if (!media.tipo) {
            const citado = citadoDe(msg);
            const mediaCitada = citado ? detectar(citado) : null;
            if (!mediaCitada?.tipo) {
                return reply(`《✧》 Responde a una imagen o video con ${usedPrefix}sticker`);
            }
            const buffer = await descargar(mediaCitada, sock).catch(() => null);
            if (!buffer) return reply('❌ No pude descargar eso.');
            const webp = await webpDeBuffer(buffer, mediaCitada.esVideo, packname, author).catch(() => null);
            if (!webp) return reply('❌ No pude convertirlo en sticker.');
            return sock.sendMessage(chat, { sticker: webp }, { quoted: msg });
        }

        const buffer = await descargar(media, sock).catch(() => null);
        if (!buffer) return reply('❌ No pude descargar eso.');
        const webp = await webpDeBuffer(buffer, media.esVideo, packname, author).catch(() => null);
        if (!webp) return reply('❌ No pude convertirlo en sticker.');
        return sock.sendMessage(chat, { sticker: webp }, { quoted: msg });
    }
};
