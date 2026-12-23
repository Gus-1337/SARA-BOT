import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const CARPETA = path.join(RAIZ, 'imagenes');
const EXTS = ['.jpg', '.jpeg', '.png', '.webp'];

export const imagenMenu = (categoria?: string): Buffer | null => {
    const nombres = [categoria, 'menu'].filter(Boolean) as string[];
    for (const nombre of nombres) {
        for (const ext of EXTS) {
            const ruta = path.join(CARPETA, nombre.toLowerCase() + ext);
            if (fs.existsSync(ruta)) return fs.readFileSync(ruta);
        }
    }
    return null;
};

export const reforzarEnvios = (sock: any): void => {
    const original = sock.sendMessage.bind(sock);
    const esMedia = (c: any) => Boolean(c?.image || c?.video || c?.audio || c?.document || c?.sticker);
    sock.sendMessage = async (jid: string, contenido: any, opciones?: any) => {
        try {
            return await original(jid, contenido, opciones);
        } catch (e: any) {
            if (!esMedia(contenido)) throw e;
            console.log('[SARA] falló la subida de media, refrescando servidores y reintentando:', String(e?.message || e).slice(0, 120));
            try {
                if (typeof sock.refreshMediaConn === 'function') await sock.refreshMediaConn(true);
            } catch {}
            await new Promise((r) => setTimeout(r, 500));
            return await original(jid, contenido, opciones);
        }
    };
};
