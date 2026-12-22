import fs from 'node:fs';
import path from 'node:path';
const CARPETA = path.join(process.cwd(), 'database');
const ARCHIVO = path.join(CARPETA, 'grupos.json');
const leer = () => { try { const d = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8')); return d && typeof d === 'object' ? d : {}; } catch { return {}; } };
const guardar = (db: any) => { try { fs.mkdirSync(CARPETA, { recursive: true }); fs.writeFileSync(ARCHIVO, JSON.stringify(db, null, 2)); } catch {} };
const clave = (v: any) => v === 'on' || v === '1' || v === 'si' || v === 'sí' || v === 'true';

export default {
    command: ['antilink'],
    description: 'Activa o desactiva el anti-link del grupo',
    category: 'admin',
    group: true,
    run: async ({ chat, args, isAdmin, isOwner, reply, usedPrefix }: any) => {
        if (!isAdmin && !isOwner) return reply('《✧》 Solo los admins pueden usar este comando.');
        const db = leer() as any;
        const modo = String((args || [])[0] || '').toLowerCase();
        if (!modo) return reply(`《✧》 Estado: *${db[chat]?.antilink ? 'activado' : 'desactivado'}*\n> Usa ${usedPrefix}antilink on|off`);
        db[chat] = { ...(db[chat] || {}), antilink: clave(modo) };
        guardar(db);
        return reply(`✅ Anti-link ${db[chat].antilink ? 'activado' : 'desactivado'}.`);
    }
};
