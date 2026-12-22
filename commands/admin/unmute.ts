import fs from 'node:fs';
import path from 'node:path';
const CARPETA = path.join(process.cwd(), 'database');
const ARCHIVO = path.join(CARPETA, 'grupos.json');
const leer = () => { try { const d = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8')); return d && typeof d === 'object' ? d : {}; } catch { return {}; } };
const guardar = (db: any) => { try { fs.mkdirSync(CARPETA, { recursive: true }); fs.writeFileSync(ARCHIVO, JSON.stringify(db, null, 2)); } catch {} };

export default {
    command: ['unmute', 'abrir'],
    description: 'Abre el grupo (solo admins)',
    category: 'admin',
    group: true,
    run: async ({ sock, chat, msg, isAdmin, isOwner, botAdmin, reply }: any) => {
        if (!isAdmin && !isOwner) return reply('《✧》 Solo los admins pueden usar este comando.');
        if (!botAdmin) return reply('《✧》 Necesito ser admin para abrir el grupo.');
        await sock.groupSettingUpdate(chat, 'not_announcement');
        const db = leer() as any;
        db[chat] = { ...(db[chat] || {}), mute: false };
        guardar(db);
        return sock.sendMessage(chat, { text: '🔓 Grupo abierto: todos pueden escribir.' }, { quoted: msg });
    }
};
