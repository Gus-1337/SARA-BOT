import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { conExif } from './sticker.ts';
import { asegurarFfmpeg, hayFfmpeg, rutaLocal } from './ffmpeg.ts';
import { config } from '../config.ts';

export type Estilo = 'img' | 'video' | 'chica' | 'attp';
export const ESTILOS: Estilo[] = ['img', 'video', 'chica', 'attp'];

const TAM = 512;
const PAD = 40;

const nombreBot = (): string => String((config as any)?.botName || 'SARA-BOT');

let fuentesListas = false;
const prepararFuentes = () => {
    if (fuentesListas) return;
    fuentesListas = true;
    try {
        const dir = path.join(process.cwd(), 'assets', 'fonts');
        if (!GlobalFonts.has('Quicksand')) GlobalFonts.registerFromPath(path.join(dir, 'Quicksand.ttf'), 'Quicksand');
        if (!GlobalFonts.has('DejaVuSans-Bold')) GlobalFonts.registerFromPath(path.join(dir, 'DejaVuSans-Bold.ttf'), 'DejaVuSans-Bold');
        if (!GlobalFonts.has('DejaVuSans')) GlobalFonts.registerFromPath(path.join(dir, 'DejaVuSans.ttf'), 'DejaVuSans');
    } catch {}
};

const limpiarBrat = (texto: string): string =>
    String(texto || '')
        .toLowerCase()
        .replace(/[¿?¡!.,;:"]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 220);

const limpiarNormal = (texto: string): string =>
    String(texto || '').replace(/\s+/g, ' ').trim().slice(0, 220);

const ajustar = (
    ctx: any,
    texto: string,
    ancho: number,
    alto: number,
    maxLineas: number,
    tamMax: number,
    tamMin: number,
    fuente: string
): { renglones: string[]; size: number } => {
    const palabras = texto.split(' ').filter(Boolean);
    let respaldo: { renglones: string[]; size: number } | null = null;

    for (let size = tamMax; size >= tamMin; size -= 2) {
        ctx.font = `${size}px ${fuente}`;
        const altoLinea = Math.round(size * 1.12);
        const renglones: string[] = [];
        let actual = '';

        for (const palabra of palabras) {
            const prueba = actual ? `${actual} ${palabra}` : palabra;
            if (ctx.measureText(prueba).width <= ancho) {
                actual = prueba;
                continue;
            }
            if (actual) renglones.push(actual);
            actual = palabra;
            while (ctx.measureText(actual).width > ancho && actual.length > 1) {
                let corte = actual.length;
                while (corte > 1 && ctx.measureText(actual.slice(0, corte)).width > ancho) corte--;
                renglones.push(actual.slice(0, corte));
                actual = actual.slice(corte);
            }
        }
        if (actual) renglones.push(actual);

        const entra = renglones.length <= maxLineas && renglones.length * altoLinea <= alto;
        if (entra) return { renglones, size };
        if (!respaldo) respaldo = { renglones, size };
    }

    ctx.font = `${tamMin}px ${fuente}`;
    return respaldo || { renglones: [texto], size: tamMin };
};

const pintarRenglones = (
    ctx: any,
    renglones: string[],
    size: number,
    opciones: { color?: string | any; y0?: number; centrado?: boolean; letras?: number; trazo?: boolean }
) => {
    const altoLinea = Math.round(size * 1.12);
    const total = renglones.length * altoLinea;
    let y = (opciones.y0 ?? Math.round((TAM - total) / 2 + size * 0.82));
    let restantes = opciones.letras ?? Infinity;

    for (const renglon of renglones) {
        if (restantes <= 0) break;
        const trozo = restantes >= renglon.length ? renglon : renglon.slice(0, restantes);
        restantes -= renglon.length;
        ctx.textAlign = opciones.centrado ? 'center' : 'left';
        const x = opciones.centrado ? TAM / 2 : PAD;
        if (opciones.trazo) {
            ctx.strokeText(trozo, x, y);
        } else {
            ctx.fillStyle = opciones.color || '#000000';
            ctx.fillText(trozo, x, y);
        }
        y += altoLinea;
    }
};

const corazar = (ctx: any, x: number, y: number, r: number, color: string, giro = 0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(giro);
    ctx.beginPath();
    ctx.moveTo(0, r * 0.35);
    ctx.bezierCurveTo(0, 0, -r, -r * 0.25, -r, -r * 0.75);
    ctx.bezierCurveTo(-r, -r * 1.35, -r * 0.25, -r * 1.35, 0, -r * 0.55);
    ctx.bezierCurveTo(r * 0.25, -r * 1.35, r, -r * 1.35, r, -r * 0.75);
    ctx.bezierCurveTo(r, -r * 0.25, 0, 0, 0, r * 0.35);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
};

const destello = (ctx: any, x: number, y: number, r: number, color: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.18, -r * 0.18, r, 0);
    ctx.quadraticCurveTo(r * 0.18, r * 0.18, 0, r);
    ctx.quadraticCurveTo(-r * 0.18, r * 0.18, -r, 0);
    ctx.quadraticCurveTo(-r * 0.18, -r * 0.18, 0, -r);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
};

export const pintarBrat = (ctx: any, texto: string, letras = Infinity) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, TAM, TAM);
    const limpio = limpiarBrat(texto) || 'brat';
    const { renglones, size } = ajustar(ctx, limpio, TAM - PAD * 2, TAM - PAD * 2, 6, 96, 30, 'DejaVuSans-Bold');
    ctx.textBaseline = 'alphabetic';
    pintarRenglones(ctx, renglones, size, { color: '#000000', letras });
};

export const pintarChica = (ctx: any, texto: string, letras = Infinity) => {
    const fondo = ctx.createLinearGradient(0, 0, TAM, TAM);
    fondo.addColorStop(0, '#ffd9ea');
    fondo.addColorStop(0.5, '#ffb7d8');
    fondo.addColorStop(1, '#f6a7ff');
    ctx.fillStyle = fondo;
    ctx.fillRect(0, 0, TAM, TAM);

    const burbujas: [number, number, number, number][] = [
        [90, 90, 130, 0.5],
        [430, 120, 95, 0.35],
        [400, 430, 140, 0.28],
        [110, 420, 80, 0.30]
    ];
    for (const [bx, by, br, alfa] of burbujas) {
        const g = ctx.createRadialGradient(bx, by, 4, bx, by, br);
        g.addColorStop(0, `rgba(255,255,255,${alfa})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
    }

    corazar(ctx, 60, 70, 20, 'rgba(255,102,163,0.85)', -0.25);
    corazar(ctx, 452, 96, 13, 'rgba(255,255,255,0.9)', 0.3);
    corazar(ctx, 470, 392, 17, 'rgba(255,102,163,0.75)', 0.15);
    corazar(ctx, 74, 430, 11, 'rgba(255,255,255,0.85)', -0.1);
    destello(ctx, 118, 168, 11, 'rgba(255,255,255,0.95)');
    destello(ctx, 410, 300, 8, 'rgba(255,255,255,0.85)');
    destello(ctx, 300, 60, 7, 'rgba(255,255,255,0.8)');

    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    const r = 34;
    const m = 22;
    ctx.beginPath();
    ctx.moveTo(m + r, m);
    ctx.lineTo(TAM - m - r, m);
    ctx.quadraticCurveTo(TAM - m, m, TAM - m, m + r);
    ctx.lineTo(TAM - m, TAM - m - r);
    ctx.quadraticCurveTo(TAM - m, TAM - m, TAM - m - r, TAM - m);
    ctx.lineTo(m + r, TAM - m);
    ctx.quadraticCurveTo(m, TAM - m, m, TAM - m - r);
    ctx.lineTo(m, m + r);
    ctx.quadraticCurveTo(m, m, m + r, m);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    const limpio = limpiarNormal(texto) || 'hola';
    const { renglones, size } = ajustar(ctx, limpio, TAM - PAD * 2 - 24, TAM - PAD * 2 - 40, 5, 74, 28, 'DejaVuSans-Bold');
    ctx.textBaseline = 'alphabetic';
    ctx.save();
    ctx.shadowColor = 'rgba(214,51,132,0.45)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    pintarRenglones(ctx, renglones, size, { color: '#ffffff', centrado: true, letras });
    ctx.restore();
};

export const pintarAttp = (ctx: any, texto: string, letras = Infinity, brillo = 0) => {
    ctx.clearRect(0, 0, TAM, TAM);
    const limpio = limpiarNormal(texto) || 'sara';
    const { renglones, size } = ajustar(ctx, limpio, TAM - PAD * 2, TAM - PAD * 2, 5, 76, 26, 'DejaVuSans-Bold');
    ctx.textBaseline = 'alphabetic';
    const renglonesNeon = renglones.map((r) => r.replace(/ /g, '  '));

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, size * 0.06);
    ctx.strokeStyle = 'rgba(10,8,26,0.96)';
    ctx.shadowColor = 'rgba(8,6,20,0.85)';
    ctx.shadowBlur = 6;
    pintarRenglones(ctx, renglonesNeon, size, { centrado: true, letras, trazo: true });
    ctx.restore();

    const g = ctx.createLinearGradient(0, TAM * 0.2, 0, TAM * 0.8);
    g.addColorStop(0, '#6ef2ff');
    g.addColorStop(0.5, '#b18cff');
    g.addColorStop(1, '#ff6fe0');
    ctx.save();
    ctx.shadowColor = 'rgba(130,95,255,0.55)';
    ctx.shadowBlur = 10;
    pintarRenglones(ctx, renglonesNeon, size, { color: g, centrado: true, letras });
    ctx.restore();

    const bx = -TAM * 0.6 + brillo * TAM * 2.2;
    const h = ctx.createLinearGradient(bx, 0, bx + 190, 0);
    h.addColorStop(0, 'rgba(255,255,255,0)');
    h.addColorStop(0.5, 'rgba(255,255,255,0.9)');
    h.addColorStop(1, 'rgba(255,255,255,0)');
    pintarRenglones(ctx, renglonesNeon, size, { color: h, centrado: true, letras });
};

const rutaFfmpeg = (): string => rutaLocal('ffmpeg');

const correr = (bin: string, args: string[], timeout = 120000): Promise<void> =>
    new Promise((ok, mal) => {
        execFile(bin, args, { timeout, maxBuffer: 8 * 1024 * 1024 }, (e, _o, err) => {
            if (e) return mal(new Error(String(err || e.message).slice(0, 200)));
            ok();
        });
    });

const framesAWebp = async (carpeta: string, fps: number, salida: string, alfa: boolean, calidad = 58): Promise<Buffer> => {
    if (!hayFfmpeg()) await asegurarFfmpeg();
    const bin = rutaFfmpeg();
    const args = [
        '-y', '-hide_banner', '-loglevel', 'error',
        '-framerate', String(fps),
        '-i', path.join(carpeta, 'f%03d.png'),
        '-vf', 'scale=512:512:flags=lanczos',
        '-vcodec', 'libwebp', '-lossless', '0', '-q:v', String(calidad),
        '-preset', 'default', '-loop', '0', '-an', '-vsync', '0'
    ];
    if (alfa) args.push('-pix_fmt', 'yuva420p');
    args.push(salida);
    await correr(bin, args);
    const buf = fs.readFileSync(salida);
    if (!buf.length) throw new Error('el webp salió vacío');
    return buf;
};

const animarAWebp = async (
    pintar: (ctx: any, progreso: number) => void,
    frames: number,
    fps: number,
    alfa: boolean,
    calidad = 58
): Promise<Buffer> => {
    const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'brat-'));
    const salida = path.join(carpeta, 'salida.webp');
    try {
        const canvas = createCanvas(TAM, TAM);
        const ctx = canvas.getContext('2d');
        for (let i = 0; i < frames; i++) {
            pintar(ctx, i / Math.max(1, frames - 1));
            const png = await canvas.encode('png');
            fs.writeFileSync(path.join(carpeta, `f${String(i).padStart(3, '0')}.png`), png);
        }
        return await framesAWebp(carpeta, fps, salida, alfa, calidad);
    } finally {
        try { fs.rmSync(carpeta, { recursive: true, force: true }); } catch {}
    }
};

const ablandar = (origen: any, factor = 3): any => {
    const chico = createCanvas(Math.round(TAM / factor), Math.round(TAM / factor));
    const cc = chico.getContext('2d');
    cc.drawImage(origen, 0, 0, chico.width, chico.height);
    const final = createCanvas(TAM, TAM);
    const fc = final.getContext('2d');
    fc.drawImage(chico, 0, 0, TAM, TAM);
    return final;
};

export async function generarWebp(texto: string, estilo: Estilo): Promise<{ data: Buffer; animado: boolean }> {
    prepararFuentes();

    if (estilo === 'img') {
        const canvas = createCanvas(TAM, TAM);
        const ctx = canvas.getContext('2d');
        pintarBrat(ctx, texto);
        return { data: await ablandar(canvas, 3).encode('webp'), animado: false };
    }

    if (estilo === 'chica') {
        const canvas = createCanvas(TAM, TAM);
        const ctx = canvas.getContext('2d');
        pintarChica(ctx, texto);
        return { data: await canvas.encode('webp'), animado: false };
    }

    if (estilo === 'video') {
        const total = limpiarBrat(texto).length || 1;
        const frames = 30;
        try {
            const data = await animarAWebp((ctx, p) => {
                const visibles = Math.min(total, Math.ceil(total * Math.min(1, p * 1.35)));
                pintarBrat(ctx, texto, visibles);
            }, frames, 15, false);
            return { data, animado: true };
        } catch (e: any) {
            console.log('[BRAT] video falló, va imagen:', e?.message);
            return await generarWebp(texto, 'img');
        }
    }

    try {
        const data = await animarAWebp((ctx, p) => {
            const total = limpiarNormal(texto).length || 1;
            const visibles = Math.min(total, Math.ceil(total * Math.min(1, p * 1.45)));
            pintarAttp(ctx, texto, visibles, p);
        }, 20, 12, true, 45);
        return { data, animado: true };
    } catch (e: any) {
        console.log('[BRAT] attp falló, va imagen:', e?.message);
        const canvas = createCanvas(TAM, TAM);
        const ctx = canvas.getContext('2d');
        pintarAttp(ctx, texto, Infinity, 0.4);
        return { data: await canvas.encode('webp'), animado: false };
    }
}

export async function sticker(texto: string, estilo: Estilo, pack = '', autor = ''): Promise<Buffer> {
    const { data } = await generarWebp(texto, estilo);
    return conExif(data, pack || nombreBot(), autor || 'SARA');
}

export const ETIQUETA: Record<Estilo, string> = {
    img: '🖼️ Brat imagen',
    video: '🎬 Brat video',
    chica: '🎀 Brat chica',
    attp: '✨ Texto animado'
};

export const esEstilo = (t: string): t is Estilo => (ESTILOS as string[]).includes(String(t).toLowerCase());


export const botonesEstilo = (texto: string, p: string): any[] =>
    ESTILOS.map((e) => ({
        name: 'quick_reply',
        buttonParamsJson: JSON.stringify({ display_text: ETIQUETA[e], id: `${p}brat ${e} ${texto}`.slice(0, 200) })
    }));
