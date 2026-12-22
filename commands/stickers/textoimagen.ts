import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import path from 'node:path';
import { webpDeBuffer, conExif } from '../../lib/sticker.ts';
import { leerMeta } from '../../lib/meta.ts';
import { config } from '../../config.ts';

const TAM = 512;
let fuentesListas = false;

const fuentes = () => {
    if (fuentesListas) return;
    fuentesListas = true;
    try {
        const dir = path.join(process.cwd(), 'assets', 'fonts');
        if (!GlobalFonts.has('DejaVuSans-Bold')) GlobalFonts.registerFromPath(path.join(dir, 'DejaVuSans-Bold.ttf'), 'DejaVuSans-Bold');
    } catch {}
};

const dibujar = (texto: string, color: string): Buffer => {
    fuentes();
    const canvas = createCanvas(TAM, TAM);
    const ctx: any = canvas.getContext('2d');
    const limpio = String(texto || 'hola').replace(/\s+/g, ' ').trim().slice(0, 180) || 'hola';
    const palabras = limpio.split(' ');

    let size = 92;
    let renglones: string[] = [];
    for (; size >= 20; size -= 2) {
        ctx.font = `${size}px DejaVuSans-Bold`;
        const alto = Math.round(size * 1.12);
        renglones = [];
        let actual = '';
        for (const w of palabras) {
            const prueba = actual ? `${actual} ${w}` : w;
            if (ctx.measureText(prueba).width <= TAM - 60) { actual = prueba; continue; }
            if (actual) renglones.push(actual);
            actual = w;
            while (ctx.measureText(actual).width > TAM - 60 && actual.length > 1) {
                let corte = actual.length;
                while (corte > 1 && ctx.measureText(actual.slice(0, corte)).width > TAM - 60) corte--;
                renglones.push(actual.slice(0, corte));
                actual = actual.slice(corte);
            }
        }
        if (actual) renglones.push(actual);
        if (renglones.length * alto <= TAM - 60) break;
    }

    const alto = Math.round(size * 1.12);
    ctx.font = `${size}px DejaVuSans-Bold`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(4, size * 0.11);
    ctx.strokeStyle = '#000000';
    ctx.fillStyle = color;

    const inicioY = TAM / 2 - ((renglones.length - 1) * alto) / 2;
    renglones.forEach((r, i) => {
        const y = inicioY + i * alto;
        ctx.strokeText(r, TAM / 2, y);
        ctx.fillText(r, TAM / 2, y);
    });

    return Buffer.from(canvas.toBuffer('image/png'));
};

export default {
    command: ['textoimagen', 'ttp'],
    description: 'Sticker de texto con contorno',
    category: 'stickers',
    run: async ({ sock, msg, chat, args, usedPrefix, sender, pushName, reply }: any) => {
        const texto = String((args || []).join(' ') || '').trim();
        if (!texto) return reply(`《✧》 Usa: ${usedPrefix}textoimagen <texto>`);

        const reaccionar = (emoji: string) => sock.sendMessage(chat, { react: { text: emoji, key: msg.key } }).catch(() => null);
        await reaccionar('🎨');

        try {
            const png = dibujar(texto, '#ffffff');
            const meta = leerMeta(sender);
            const webp = await webpDeBuffer(png, false, meta.pack || config.botName, meta.author || String(pushName || config.devName));
            await sock.sendMessage(chat, { sticker: webp }, { quoted: msg });
            await reaccionar('✅');
        } catch (e: any) {
            await reaccionar('❌');
            return reply(`❌ No pude crear el sticker. ${String(e?.message || '').slice(0, 80)}`);
        }
    }
};
