import fs from 'node:fs';
import path from 'node:path';

const CARPETA = path.join(process.cwd(), 'database');
const ARCHIVO = path.join(CARPETA, 'grupos.json');
const leer = () => { try { const d = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8')); return d && typeof d === 'object' ? d : {}; } catch { return {}; } };
const guardar = (db: any) => { try { fs.mkdirSync(CARPETA, { recursive: true }); fs.writeFileSync(ARCHIVO, JSON.stringify(db, null, 2)); } catch {} };
const clave = (v: any) => v === 'on' || v === '1' || v === 'si' || v === 'sí' || v === 'true';

export default {
    command: ['bye', 'despedida'],
    description: 'Activa o desactiva la despedida del grupo',
    category: 'admin',
    group: true,
    run: async ({ chat, args, isAdmin, isOwner, reply, usedPrefix }: any) => {
        if (!isAdmin && !isOwner) return reply('《✧》 Solo los admins pueden usar este comando.');
        const db = leer() as any;
        const modo = String((args || [])[0] || '').toLowerCase();
        if (!modo) return reply(`《✧》 Estado: *${db[chat]?.bye ? 'activado' : 'desactivado'}*\n> Usa ${usedPrefix}bye on|off`);
        db[chat] = { ...(db[chat] || {}), bye: clave(modo) };
        guardar(db);
        return reply(`✅ Despedida ${db[chat].bye ? 'activada' : 'desactivada'}.`);
    }
};
