const soloDigitos = (x: any) => String(x || '').split('@')[0].split(':')[0].replace(/\D/g, '');

const esLid = (jid: any) => /@lid$/i.test(String(jid || ''));

export interface Alts {
    sender: string;
    alt: string;
}

export const candidatosDe = (msg: any, chat: string): Alts => {
    const key = msg?.key || {};
    const sender = key.participant || key.remoteJid || chat || '';
    const alts = [
        key.participantAlt,
        key.remoteJidAlt,
        key.participantPn,
        key.senderPn,
        msg?.participantAlt,
        msg?.remoteJidAlt,
        msg?.senderPn
    ].filter(Boolean);
    const ctxInfo: any = Object.values(msg?.message || {}).find((v: any) => v?.contextInfo);
    const ctxAlt = ctxInfo?.contextInfo?.participantAlt || ctxInfo?.contextInfo?.remoteJidAlt;
    if (ctxAlt) alts.push(ctxAlt);
    const primero = alts.map(String).find((x) => !esLid(x)) || String(alts[0] || '');
    return { sender: String(sender), alt: primero };
};

import fs from 'node:fs';
import path from 'node:path';

const ARCHIVO = path.join(process.cwd(), 'database', 'lids.json');
const cache = new Map<string, string>();
const TTL = 30 * 60 * 1000;
const cacheMs = new Map<string, number>();

try {
    const previo = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8')) || {};
    for (const [k, v] of Object.entries(previo)) {
        cache.set(String(k), String(v));
        cacheMs.set(String(k), Date.now());
    }
} catch {}

const desdeArchivo = (lid: string): string | null => {
    try {
        const data = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8')) || {};
        return data[lid] ? String(data[lid]) : null;
    } catch {
        return null;
    }
};

export const numerosDe = async (sock: any, jid: any): Promise<string[]> => {
    const salida = new Set<string>();
    const j = String(jid || '');
    if (!j) return [];
    const propio = soloDigitos(j);
    if (propio && !esLid(j)) salida.add(propio);
    if (propio && esLid(j)) {
        const guardado = cache.get(propio);
        if (guardado && Date.now() - (cacheMs.get(propio) || 0) < TTL) {
            for (const n of guardado.split(',')) if (n) salida.add(n);
        }
    }
    if (propio && esLid(j)) {
        const deArchivo = desdeArchivo(propio);
        if (deArchivo) salida.add(deArchivo);
    }
    const mapa = sock?.signalRepository?.lidMapping;
    if (mapa && typeof mapa.getPNForLID === 'function' && esLid(j)) {
        try {
            const pn = await mapa.getPNForLID(j);
            const d = soloDigitos(pn);
            if (d) {
                salida.add(d);
                cache.set(propio, d);
                cacheMs.set(propio, Date.now());
            }
        } catch {}
    }
    return [...salida];
};

export const resolverNumeros = async (sock: any, msg: any, chat: string): Promise<{ sender: string; jidAlt: string; numeros: string[] }> => {
    const { sender, alt } = candidatosDe(msg, chat);
    const numeros = new Set<string>();
    for (const j of [sender, alt]) {
        for (const n of await numerosDe(sock, j)) numeros.add(n);
    }
    if (!numeros.size && esLid(sender)) {
        const porSocket = await buscarPorSocket(sock, sender);
        if (porSocket) {
            numeros.add(porSocket);
            agregarLidCache(sender, porSocket);
        }
    }
    return { sender, jidAlt: alt, numeros: [...numeros] };
};

let guardando = false;
const persistir = () => {
    if (guardando || cache.size === 0) return;
    guardando = true;
    try {
        const actual: Record<string, string> = (() => {
            try { return JSON.parse(fs.readFileSync(ARCHIVO, 'utf8')) || {}; } catch { return {}; }
        })();
        for (const [k, v] of cache) actual[k] = v;
        fs.mkdirSync(path.dirname(ARCHIVO), { recursive: true });
        fs.writeFileSync(ARCHIVO, JSON.stringify(actual, null, 2));
    } catch {} finally {
        guardando = false;
    }
};

export const agregarLidCache = (lid: string, pn: string) => {
    const l = soloDigitos(lid);
    const p = soloDigitos(pn);
    if (!l || !p) return;
    cache.set(l, p);
    cacheMs.set(l, Date.now());
    persistir();
};

export const guardarLids = (pares: Record<string, string>) => {
    for (const [k, v] of Object.entries(pares || {})) agregarLidCache(k, v);
};

export const buscarPorSocket = async (sock: any, lid: string): Promise<string | null> => {
    const objetivo = soloDigitos(lid);
    if (!objetivo) return null;
    const pares: [any, any][] = [
        [sock?.authState?.creds?.me?.lid, sock?.authState?.creds?.me?.id],
        [sock?.user?.lid, sock?.user?.id]
    ];
    for (const [l, p] of pares) {
        if (l && p && soloDigitos(l) === objetivo) return soloDigitos(p);
    }
    return null;
};

