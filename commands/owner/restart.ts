import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

export const RESTART_CODE = 42;

const ARCHIVO = path.join(process.cwd(), 'restart-pendiente.json');

const SUPERVISADO = process.env.SARA_SUPERVISOR === '1';

const cabecera = (titulo: string): string =>
`╭───── ⋆ ✦ ⋆ ─────╮
     ${titulo}
╰───── ⋆ ✦ ⋆ ─────╯`;

const relanzar = () => {
    try {
        const args = [...process.execArgv, ...process.argv.slice(1)];
        const hijo = spawn(process.execPath, args, {
            cwd: process.cwd(),
            env: { ...process.env, SARA_REINICIO: String(process.pid) },
            stdio: 'inherit',
            detached: true
        });
        hijo.unref();
    } catch {
        process.exit(RESTART_CODE);
    }
    setTimeout(() => process.exit(0), 800);
};

const actualizarCodigo = (): { hubo: boolean } => {
    try {
        const r = spawnSync(process.execPath, ['scripts/actualizar.mjs'], { cwd: process.cwd(), encoding: 'utf8', timeout: 240000 });
        const salida = String(r.stdout || '');
        if (r.stdout) process.stdout.write(r.stdout);
        return { hubo: /ACTUALIZADO=1/.test(salida) };
    } catch {
        return { hubo: false };
    }
};

export const avisarReinicio = async (sock: any) => {
    try {
        if (!fs.existsSync(ARCHIVO)) return;
        const { chat } = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8'));
        fs.unlinkSync(ARCHIVO);
        if (!chat) return;
        await sock.sendMessage(chat, { text: cabecera('REINICIO COMPLETO') });
    } catch {}
};

export default {
    command: ['restart', 'reiniciar', 'reboot'],
    description: 'Reinicia el bot',
    category: 'owner',
    owner: true,
    run: async ({ sock, chat, msg }: any) => {
        const reply = (t: string) => sock.sendMessage(chat, { text: t }, { quoted: msg });

        try { fs.writeFileSync(ARCHIVO, JSON.stringify({ chat, fecha: Date.now() })); } catch {}

        await sock.sendMessage(chat, { react: { text: '🔄', key: msg.key } }).catch(() => null);
        await reply(cabecera('REINICIANDO'));

        if (SUPERVISADO) {
            setTimeout(() => { actualizarCodigo(); process.exit(RESTART_CODE); }, 1500);
            return;
        }

        setTimeout(async () => {
            const { hubo } = actualizarCodigo();
            if (!hubo) {
                try {
                    const { reiniciarEnCaliente } = await import('../../index.ts');
                    if (await reiniciarEnCaliente()) return;
                } catch {}
            }
            relanzar();
        }, 1500);
    }
};
