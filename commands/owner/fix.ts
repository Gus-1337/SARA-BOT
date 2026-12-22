import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { cargarComandos } from '../../handler.ts';

const execAsync = promisify(exec);

const MAX_ARCHIVOS = 20;
const LINEA = '┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄';
const ENTORNO_GIT = { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_EDITOR: 'true', GIT_MERGE_AUTOEDIT: 'no' };
const OPCIONES_GIT = { env: ENTORNO_GIT, timeout: 150000, maxBuffer: 10 * 1024 * 1024 };

const ESTADOS: Record<string, string> = {
    A: '✚ nuevo',
    M: '✎ editado',
    D: '✖ eliminado',
    R: '↻ renombrado',
    C: '⎘ copiado',
    T: '✎ tipo cambiado'
};

const git = async (comando: string): Promise<string> => {
    const { stdout } = await execAsync(comando, OPCIONES_GIT);
    return stdout;
};

const gitSuave = async (comando: string): Promise<string | null> => {
    try {
        return await git(comando);
    } catch {
        return null;
    }
};

const cabecera = (titulo: string): string =>
`╭───── ⋆ ✦ ⋆ ─────╮
     ${titulo}
╰───── ⋆ ✦ ⋆ ─────╯`;

const cambiarNombre = (salida: string): [string, string][] =>
    salida
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => {
            const [estado, ...rutas] = l.split('\t');
            return [estado, rutas.join(' → ')] as [string, string];
        });

export default {
    command: ['fix', 'pull', 'update'],
    description: 'Jala la actualización de GitHub y recarga los comandos',
    category: 'owner',
    owner: true,
    run: async ({ sock, chat, msg, reply }: any) => {
        const responder = (texto: string) => (reply ? reply(texto) : sock.sendMessage(chat, { text: texto }, { quoted: msg }));

        try {
            const esRepo = await gitSuave('git rev-parse --is-inside-work-tree');
            if (!esRepo || !/true/.test(esRepo)) {
                return responder(`${cabecera('SIN REPOSITORIO')}\n\n  ▸ esta instalación no tiene carpeta .git`);
            }

            const antes = (await git('git rev-parse HEAD')).trim();
            const rama = (await git('git rev-parse --abbrev-ref HEAD')).trim() || 'main';

            await gitSuave('git fetch --prune --tags --force origin') ?? (await git('git fetch --prune --force origin'));

            const candidatos = [`origin/${rama}`, 'origin/main', 'origin/master'];
            let destino = '';
            for (const c of candidatos) {
                const sha = await gitSuave(`git rev-parse --verify --quiet ${c}`);
                if (sha && sha.trim()) { destino = c; break; }
            }
            if (!destino) {
                return responder(`${cabecera('SISTEMA AL DÍA')}\n\n  ▸ no hay rama remota para comparar`);
            }

            let respaldo = '';
            const adelante = await gitSuave(`git rev-list --count ${destino}..HEAD`);
            if (adelante && Number(adelante.trim()) > 0) {
                const marca = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
                respaldo = `backup-local-${marca}`;
                await gitSuave(`git branch ${respaldo} HEAD`);
            }

            const sucio = (await gitSuave('git status --porcelain')) || '';
            const conStash = sucio.split('\n').some((l) => l.trim() && !l.trim().startsWith('??'));
            if (conStash) await gitSuave('git stash push -m "sara-fix-auto"');

            await git(`git reset --hard ${destino}`);

            if (conStash) await gitSuave('git stash pop');

            const despues = (await git('git rev-parse HEAD')).trim();
            const diff = cambiarNombre((await gitSuave(`git diff --name-status ${antes} ${despues}`)) || '');
            const historialCambio = antes !== despues;

            if (!historialCambio || diff.length === 0) {
                const n1 = await cargarComandos().catch(() => 0);
                return responder(
                    `${cabecera('SISTEMA AL DÍA')}\n\n` +
                    `  ▸ comandos activos  ${n1}\n` +
                    `  ▸ versión  ${despues.slice(0, 7)}` +
                    (respaldo ? `\n  ▸ respaldo  ${respaldo}` : '')
                );
            }

            const n2 = await cargarComandos().catch(() => 0);
            const archivos = diff.map(([estado, rutas]) => {
                const etiqueta = ESTADOS[estado[0]] || '✎ cambiado';
                return `› ${rutas}  ${etiqueta}`;
            });
            const mostrados = archivos.slice(0, MAX_ARCHIVOS);
            const extra = archivos.length - mostrados.length;
            const bloque = mostrados.length
                ? '```' + mostrados.join('\n') + (extra > 0 ? `\n… y ${extra} más` : '') + '```\n'
                : '';

            const tocaMotor = diff.some(([, rutas]) => /(^|[\s,]+)(lib\/|index\.ts)/.test(rutas));

            return responder(
                `${cabecera('ACTUALIZACIÓN EXITOSA')}\n\n` +
                `  ▸ editor  ${'Gus1337'}\n` +
                `  ▸ cambios  ${archivos.length}\n` +
                bloque +
                `  ▸ comandos activos  ${n2}\n` +
                `${LINEA}\n` +
                (tocaMotor
                    ? '  ⚠ se actualizó el motor (lib/): manda .restart para que tome efecto'
                    : '  ▸ comandos recargados sin reiniciar')
            );
        } catch (err: any) {
            const detalle = String(err?.stderr || err?.message || err)
                .split('\n')
                .map((l) => l.trim())
                .filter((l) => l && !l.startsWith('From '))
                .pop() || 'error desconocido';
            return responder(`${cabecera('NO SE PUDO ACTUALIZAR')}\n\n  ▸ ${detalle.slice(0, 180)}`);
        }
    }
};
