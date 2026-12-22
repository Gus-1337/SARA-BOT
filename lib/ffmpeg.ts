import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync, spawn } from 'node:child_process';

const RAIZ = process.cwd();
const CARPETA_BIN = path.join(RAIZ, 'bin');
const CARPETA_TMP = path.join(RAIZ, 'tmp');

let rutaFfmpeg: string | null = null;
let instalando: Promise<string> | null = null;

export const carpetaTmp = (): string => {
    fs.mkdirSync(CARPETA_TMP, { recursive: true });
    return CARPETA_TMP;
};

export const rutaLocal = (nombre: string): string =>
    path.join(CARPETA_BIN, process.platform === 'win32' ? `${nombre}.exe` : nombre);

const ejecuta = (bin: string, args: string[]): boolean => {
    try {
        execFileSync(bin, args, { timeout: 15000, stdio: 'ignore' });
        return true;
    } catch {
        return false;
    }
};

export const hayFfmpeg = (): boolean => {
    if (rutaFfmpeg && fs.existsSync(rutaFfmpeg)) return true;
    const local = rutaLocal('ffmpeg');
    if (fs.existsSync(local) && ejecuta(local, ['-version'])) {
        rutaFfmpeg = local;
        return true;
    }
    const sistema = ejecuta('ffmpeg', ['-version']) ? 'ffmpeg' : '';
    if (sistema) rutaFfmpeg = sistema;
    return Boolean(sistema);
};

const descargar = async (url: string): Promise<Buffer> => {
    const res = await fetch(url, { signal: AbortSignal.timeout(180000) });
    if (!res.ok) throw new Error(`http ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
};

export const asegurarFfmpeg = (): Promise<boolean> => {
    if (hayFfmpeg()) return Promise.resolve(true);
    if (instalando) return instalando.then(() => true, () => false);
    instalando = (async () => {
        if (process.platform !== 'linux') throw new Error('sin ffmpeg');
        const archivo = process.arch === 'arm64' ? 'ffmpeg-linux-arm64' : 'ffmpeg-linux-x64';
        const destino = rutaLocal('ffmpeg');
        fs.mkdirSync(path.dirname(destino), { recursive: true });
        const gz = await descargar(`https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/${archivo}.gz`);
        const buf = zlib.gunzipSync(gz);
        if (buf.length < 5 * 1024 * 1024) throw new Error('binario incompleto');
        fs.writeFileSync(destino, buf);
        fs.chmodSync(destino, 0o755);
        if (!ejecuta(destino, ['-version'])) throw new Error('no ejecuta');
        rutaFfmpeg = destino;
        if (!String(process.env.PATH || '').includes(path.dirname(destino))) {
            process.env.PATH = `${path.dirname(destino)}:${process.env.PATH || ''}`;
        }
        return destino;
    })().catch((e: any) => {
        instalando = null;
        throw e;
    });
    return instalando.then(() => true, () => false);
};

export const binFfmpeg = (): string => rutaFfmpeg || rutaLocal('ffmpeg');

export const correr = (args: string[], topeMs = 60000): Promise<{ stderr: string }> =>
    new Promise((ok, mal) => {
        const proc = spawn(binFfmpeg(), args, { stdio: ['ignore', 'ignore', 'pipe'] });
        let stderr = '';
        const reloj = setTimeout(() => {
            try { proc.kill('SIGKILL'); } catch {}
        }, topeMs);
        proc.stderr.on('data', (c: Buffer) => { stderr += String(c); });
        proc.on('error', (e) => { clearTimeout(reloj); mal(e); });
        proc.on('close', (codigo) => {
            clearTimeout(reloj);
            if (codigo && codigo !== 0 && !stderr) return mal(new Error(`ffmpeg salio con ${codigo}`));
            ok({ stderr });
        });
    });

export const correrPipe = (args: string[], entrada: Buffer, topeMs = 60000): Promise<{ salida: Buffer; stderr: string }> =>
    new Promise((ok, mal) => {
        const proc = spawn(binFfmpeg(), args, { stdio: ['pipe', 'pipe', 'pipe'] });
        const trozos: Buffer[] = [];
        let stderr = '';
        const reloj = setTimeout(() => {
            try { proc.kill('SIGKILL'); } catch {}
        }, topeMs);
        proc.stdout.on('data', (c: Buffer) => trozos.push(c));
        proc.stderr.on('data', (c: Buffer) => { stderr += String(c); });
        proc.on('error', (e) => { clearTimeout(reloj); mal(e); });
        proc.on('close', () => {
            clearTimeout(reloj);
            ok({ salida: Buffer.concat(trozos), stderr });
        });
        proc.stdin.on('error', () => {});
        proc.stdin.end(entrada);
    });
