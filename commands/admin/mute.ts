import fs from 'node:fs';
import path from 'node:path';
const CARPETA = path.join(process.cwd(), 'database');
const ARCHIVO = path.join(CARPETA, 'grupos.json');
const leer = () => { try { const d = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8')); return d && typeof d === 'object' ? d : {}; } catch { return {}; } };
const guardar = (db: any) => { try { fs.mkdirSync(CARPETA, { recursive: true }); fs.writeFileSync(ARCHIVO, JSON.stringify(db, null, 2)); } catch {} };

export default {
    command: ['mute', 'silenciar'],
    description: 'Cierra el grupo (solo admins)',
    category: 'admin',
    group: true,
    run: async ({ sock, chat, msg, isAdmin, isOwner, botAdmin, reply }: any) => {
        if (!isAdmin && !isOwner) return reply('《✧》 Solo los admins pueden usar este comando.');
        if (!botAdmin) return reply('《✧》 Necesito ser admin para cerrar el grupo.');
        await sock.groupSettingUpdate(chat, 'announcement');
        const db = leer() as any;
        db[chat] = { ...(db[chat] || {}), mute: true };
        guardar(db);
        return sock.sendMessage(chat, { text: '🔒 Grupo cerrado: solo los admins pueden escribir.' }, { quoted: msg });
    }
};
