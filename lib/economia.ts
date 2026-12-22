import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.ts';

const CARPETA = path.join(process.cwd(), 'database');
const ARCHIVO = path.join(CARPETA, 'economia.json');

export const MONEDA = () => String((config as any)?.coin || 'Yenes');

export const GANANCIA_BASE = 2;

export const HORA = 60 * 60 * 1000;
export const DIA = 24 * HORA;
export const MIN = 60 * 1000;

export interface EcoUser {
    coins: number;
    banco: number;
    streak: number;
    lastDaily: number;
    lastWork: number;
    lastMine: number;
    lastCrime: number;
    lastSteal: number;
    lastFish: number;
    lastCazar: number;
    lastRobo: number;
    buffs: { id: string; hasta: number }[];
    inventario: Record<string, number>;
}

const nuevo = (): EcoUser => ({
    coins: 0,
    banco: 0,
    streak: 0,
    lastDaily: 0,
    lastWork: 0,
    lastMine: 0,
    lastCrime: 0,
    lastSteal: 0,
    lastFish: 0,
    lastCazar: 0,
    lastRobo: 0,
    buffs: [],
    inventario: {}
});

const digitos = (x: any) => String(x || '').split('@')[0].split(':')[0].replace(/\D/g, '');

type DB = Record<string, EcoUser>;

const leer = (): DB => {
    try {
        const d = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8'));
        return d && typeof d === 'object' ? d : {};
    } catch {
        return {};
    }
};

const guardar = (db: DB) => {
    try {
        fs.mkdirSync(CARPETA, { recursive: true });
        fs.writeFileSync(ARCHIVO, JSON.stringify(db));
    } catch {}
};

export const usuario = (jid: any, crear = true): EcoUser | null => {
    const n = digitos(jid);
    if (!n) return null;
    const db = leer();
    if (!db[n]) {
        if (!crear) return null;
        db[n] = nuevo();
        guardar(db);
    }
    const u = db[n];
    u.buffs = u.buffs || [];
    u.inventario = u.inventario || {};
    return u;
};

export const guardarUsuario = (jid: any, u: EcoUser) => {
    const n = digitos(jid);
    if (!n) return;
    const db = leer();
    db[n] = u;
    guardar(db);
};

export const todos = (): Array<{ jid: string; u: EcoUser }> => {
    const db = leer();
    return Object.entries(db).map(([jid, u]) => ({ jid, u }));
};

export const money = (n: number): string => Math.floor(Number(n) || 0).toLocaleString('es-PE');

export const coin = (): string => MONEDA();

export const formatDuration = (ms: number): string => {
    if (ms <= 0) return '0s';
    const h = Math.floor(ms / HORA);
    const m = Math.floor((ms % HORA) / MIN);
    const s = Math.floor((ms % MIN) / 1000);
    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
};

export const titulo = (t: string): string =>
`╭─── ── ──────── ── ───╮
   ✦ ${t}
╰─── ── ──────── ── ───╯`;

export const bloqueadoPorAdmin = (_chat: string): boolean => false;

export const coinMultiplier = (u: EcoUser): number => (buffActivo(u, 'coinboost') ? 2 : 1);

export const buffActivo = (u: EcoUser, id: string): boolean =>
    (u.buffs || []).some((b) => b.id === id && b.hasta > Date.now());

export const agregarBuff = (u: EcoUser, id: string, ms: number) => {
    u.buffs = (u.buffs || []).filter((b) => !(b.id === id && b.hasta <= Date.now()));
    const hay = u.buffs.find((b) => b.id === id);
    if (hay) hay.hasta = Math.max(hay.hasta, Date.now()) + ms;
    else u.buffs.push({ id, hasta: Date.now() + ms });
};

export const gastar = (u: EcoUser, monto: number): boolean => {
    if ((u.coins || 0) < monto) return false;
    u.coins -= monto;
    return true;
};

export const sumar = (u: EcoUser, monto: number) => {
    u.coins = (u.coins || 0) + monto;
};

export const total = (u: EcoUser): number => (u.coins || 0) + (u.banco || 0);

export const TIENDA: Array<{ id: string; nombre: string; precio: number; buff?: string; ms?: number; desc: string }> = [
    { id: 'coinboost', nombre: 'Coinboost', precio: 5000, buff: 'coinboost', ms: 2 * HORA, desc: 'Ganas el doble en work, daily, mine, fish y crime' },
    { id: 'suerte', nombre: 'Poción de suerte', precio: 3500, buff: 'luck', ms: 2 * HORA, desc: 'Más probabilidad en robar y pescar' },
    { id: 'energia', nombre: 'Energía', precio: 2500, buff: 'energy', ms: 2 * HORA, desc: 'Reduce a la mitad los tiempos de espera' }
];

export const parseApuesta = (raw: string | undefined, saldo: number, min = 200): { bet: number } | { error: string } => {
    const s = String(raw || '').toLowerCase().trim();
    if (!s) return { error: 'Indica cuánto apostar (o escribe all).' };
    const bet = ['all', 'todo', 'max'].includes(s) ? Math.floor(saldo) : Math.floor(Number(s.replace(/[^\d]/g, '')));
    if (!Number.isFinite(bet) || bet <= 0) return { error: 'Monto inválido.' };
    if (bet < min) return { error: `El mínimo es *${money(min)}* ${coin()}.` };
    if (bet > saldo) return { error: `No tienes suficiente. Tienes *${money(saldo)}* ${coin()}.` };
    return { bet };
};
