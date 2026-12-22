import fs from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { asegurarFfmpeg, correr, correrPipe, carpetaTmp } from './ffmpeg.ts';

const TOPE = 950 * 1024;
const DURACION_MAX = 6.5;
const SONDEO = ['-probesize', '5M', '-analyzeduration', '5M'];
const ESCALA = 'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000,setsar=1';

const temporal = (ext: string) =>
    path.join(carpetaTmp(), `sticker-${randomBytes(6).toString('hex')}.${ext}`);

const crearExif = (packname: string, author: string, emojis: string[] = ['✨']): Buffer => {
    const json = {
        'sticker-pack-id': 'com.sarabot.sticker',
        'sticker-pack-name': String(packname ?? ''),
        'sticker-pack-publisher': String(author ?? ''),
        emojis
    };
    const atributo = Buffer.from([
        0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00,
        0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00,
        0x00, 0x00, 0x16, 0x00, 0x00, 0x00
    ]);
    const cuerpo = Buffer.from(JSON.stringify(json), 'utf-8');
    const exif = Buffer.concat([atributo, cuerpo]);
    exif.writeUIntLE(cuerpo.length, 14, 4);
    return exif;
};

export const conExif = (webp: Buffer, packname: string, author: string, emojis: string[] = ['✨']): Buffer => {
    if (
        !Buffer.isBuffer(webp) || webp.length < 16 ||
        webp.toString('ascii', 0, 4) !== 'RIFF' ||
        webp.toString('ascii', 8, 12) !== 'WEBP'
    ) return webp;

    const datos = crearExif(packname, author, emojis);
    const partes: Array<{ id: string; data: Buffer }> = [];
    let offset = 12;
    let tieneVp8x = false;
    let animado = false;

    while (offset + 8 <= webp.length) {
        const id = webp.toString('ascii', offset, offset + 4);
        const size = webp.readUInt32LE(offset + 4);
        const final = Math.min(webp.length, offset + 8 + size + (size % 2));
        const trozo = Buffer.from(webp.subarray(offset, final));
        if (id === 'VP8X') tieneVp8x = true;
        if (id === 'ANIM' || id === 'ANMF') animado = true;
        if (id !== 'EXIF') partes.push({ id, data: trozo });
        offset = final;
    }

    if (!tieneVp8x) {
        const vp8x = Buffer.alloc(18);
        vp8x.write('VP8X', 0, 4, 'ascii');
        vp8x.writeUInt32LE(10, 4);
        vp8x[8] = 0x18;
        vp8x.writeUIntLE(511, 12, 3);
        vp8x.writeUIntLE(511, 15, 3);
        partes.unshift({ id: 'VP8X', data: vp8x });
    } else {
        const entrada = partes.find((p) => p.id === 'VP8X');
        if (entrada && entrada.data.length >= 18) {
            entrada.data[8] |= 0x08;
            if (animado) entrada.data[8] |= 0x02;
        }
    }

    const cabecera = Buffer.alloc(8);
    cabecera.write('EXIF', 0, 4, 'ascii');
    cabecera.writeUInt32LE(datos.length, 4);
    const relleno = datos.length % 2 ? Buffer.from([0]) : Buffer.alloc(0);
    partes.push({ id: 'EXIF', data: Buffer.concat([cabecera, datos, relleno]) });

    const cuerpo = Buffer.concat(partes.map((p) => p.data));
    const riff = Buffer.alloc(12);
    riff.write('RIFF', 0, 4, 'ascii');
    riff.writeUInt32LE(cuerpo.length + 4, 4);
    riff.write('WEBP', 8, 4, 'ascii');
    return Buffer.concat([riff, cuerpo]);
};

const SONDEO_GENERAL = ['-hide_banner', '-threads', '1', ...SONDEO];

const codificar = async (principal: Buffer, esVideo: boolean, fps: number, calidad: number): Promise<Buffer> => {
    const args = [
        '-hide_banner', '-loglevel', 'error', '-threads', '1', '-filter_threads', '1', ...SONDEO,
        '-i', 'pipe:0',
        '-an', '-t', String(esVideo ? DURACION_MAX : 1),
        '-vf', `${esVideo ? `fps=${fps},` : ''}${ESCALA}`,
        '-pix_fmt', 'yuva420p',
        '-c:v', 'libwebp', '-lossless', '0', '-compression_level', '2', '-q:v', String(calidad),
        '-f', 'webp', 'pipe:1'
    ];
    const { salida } = await correrPipe(args, principal, 60000);
    if (!salida.length) throw new Error('sticker vacio');
    return salida;
};

export const webpDeBuffer = async (buffer: Buffer, esVideo: boolean, packname: string, author: string): Promise<Buffer> => {
    await asegurarFfmpeg();
    const perfiles: Array<[number, number]> = esVideo ? [[10, 30], [8, 24], [6, 18]] : [[2, 85], [2, 70], [1, 55]];
    let mejor: Buffer | null = null;
    for (const [fps, calidad] of perfiles) {
        const salida = await codificar(buffer, esVideo, fps, calidad).catch(() => null);
        if (!salida) continue;
        if (!mejor || salida.length < mejor.length) mejor = salida;
        if (salida.length <= TOPE) break;
    }
    if (!mejor) throw new Error('no se pudo convertir a sticker');
    return conExif(mejor, packname, author);
};

export const webpDeArchivo = async (ruta: string, esVideo: boolean, packname: string, author: string): Promise<Buffer> => {
    await asegurarFfmpeg();
    const buffer = await fs.readFile(ruta);

    const cabecera = buffer.subarray(0, 12).toString('ascii');
    if (cabecera.slice(0, 4) === 'RIFF' && cabecera.slice(8, 12) === 'WEBP' && buffer.length <= TOPE) {
        return conExif(buffer, packname, author);
    }

    const salida = temporal('webp');
    try {
        const perfiles: Array<[number, number]> = esVideo ? [[10, 30], [8, 24], [6, 18]] : [[2, 85], [2, 70], [1, 55]];
        let valido = false;
        for (const [fps, calidad] of perfiles) {
            const args = [
                '-hide_banner', '-loglevel', 'error', '-y', '-threads', '1', '-filter_threads', '1', ...SONDEO,
                '-i', ruta,
                '-an', '-t', String(esVideo ? DURACION_MAX : 1),
                '-vf', `${esVideo ? `fps=${fps},` : ''}${ESCALA}`,
                '-pix_fmt', 'yuva420p',
                '-c:v', 'libwebp', '-lossless', '0', '-compression_level', '2', '-q:v', String(calidad),
                salida
            ];
            try {
                await correr(args, 60000);
                const info = await fs.stat(salida).catch(() => null);
                if (info && info.size > 200 && info.size <= TOPE) {
                    valido = true;
                    break;
                }
            } catch {}
        }
        if (!valido) throw new Error('no se pudo convertir a sticker');
        return conExif(await fs.readFile(salida), packname, author);
    } finally {
        await fs.unlink(salida).catch(() => {});
    }
};

export const sondearBuffer = async (buffer: Buffer): Promise<{ audio: boolean; video: boolean; segundos: number }> => {
    await asegurarFfmpeg();
    const { stderr } = await correrPipe([...SONDEO_GENERAL, '-i', 'pipe:0'], buffer, 20000).catch(() => ({ salida: Buffer.alloc(0), stderr: '' }));
    const d = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(stderr);
    return {
        audio: /Stream #\d+:\d+.*: Audio:/i.test(stderr),
        video: /Stream #\d+:\d+.*: Video:/i.test(stderr),
        segundos: d ? Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3]) : 0
    };
};
