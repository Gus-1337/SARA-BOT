import fs from 'node:fs';
import path from 'node:path';

const CARPETA = path.join(process.cwd(), 'database');
const ARCHIVO = path.join(CARPETA, 'meta.json');

type Meta = { pack?: string; author?: string };

const digitos = (x: any) => String(x || '').split('@')[0].split(':')[0].replace(/\D/g, '');

const leerTodo = (): Record<string, Meta> => {
    try {
        const data = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8'));
        return data && typeof data === 'object' ? data : {};
    } catch {
        return {};
    }
};

const guardarTodo = (todo: Record<string, Meta>) => {
    try {
        fs.mkdirSync(CARPETA, { recursive: true });
        fs.writeFileSync(ARCHIVO, JSON.stringify(todo, null, 2));
    } catch {}
};

export const leerMeta = (jid: any): Meta => {
    const n = digitos(jid);
    if (!n) return {};
    return leerTodo()[n] || {};
};

export const guardarMeta = (jid: any, meta: Meta): Meta => {
    const n = digitos(jid);
    if (!n) return {};
    const todo = leerTodo();
    const actual = { ...(todo[n] || {}), ...meta };
    todo[n] = actual;
    guardarTodo(todo);
    return actual;
};

export const borrarMeta = (jid: any): boolean => {
    const n = digitos(jid);
    if (!n) return false;
    const todo = leerTodo();
    if (!todo[n]) return false;
    delete todo[n];
    guardarTodo(todo);
    return true;
};
