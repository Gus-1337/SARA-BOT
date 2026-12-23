import { execSync } from 'node:child_process';
import fs from 'node:fs';

const run = (cmd, opts = {}) => execSync(cmd, { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, timeout: 180000, ...opts }).toString().trim();

const salir = (cambio) => {
    console.log(cambio ? 'ACTUALIZADO=1' : 'ACTUALIZADO=0');
    process.exit(0);
};

try {
    if (!fs.existsSync('.git')) salir(false);
    const rama = run('git rev-parse --abbrev-ref HEAD') || 'main';
    const antes = run('git rev-parse HEAD');

    run('git fetch --prune --force origin');
    const destino = ['origin/' + rama, 'origin/main'].find((c) => {
        try { run(`git rev-parse --verify --quiet ${c}`); return true; } catch { return false; }
    });
    if (!destino) salir(false);

    const adelante = Number(run(`git rev-list --count ${destino}..HEAD`) || 0);
    if (adelante > 0) {
        const marca = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        run(`git branch backup-local-${marca} HEAD`);
        console.log(`[SARA] tenías ${adelante} commit(s) locales, quedaron en backup-local-${marca}`);
    }

    const sucio = run('git status --porcelain').split('\n').some((l) => l.trim() && !l.startsWith('??'));
    if (sucio) run('git stash push -m "sara-auto-update"');
    run(`git reset --hard ${destino}`);
    if (sucio) { try { run('git stash pop'); } catch {} }

    const despues = run('git rev-parse HEAD');
    if (antes === despues) salir(false);

    const cambiaDeps = run(`git diff --name-only ${antes} ${despues}`).split('\n').some((f) => /^package(-lock)?\.json$/.test(f));
    if (cambiaDeps) run('npm install --no-audit --no-fund', { stdio: 'inherit' });

    console.log(`[SARA] actualizado ${antes.slice(0, 7)} -> ${despues.slice(0, 7)}`);
    salir(true);
} catch (e) {
    console.log('[SARA] no pude actualizar desde GitHub, sigo con la versión local:', String(e?.message || e).split('\n')[0].slice(0, 160));
    salir(false);
}
