import os from 'node:os';

const mb = (n: number) => `${Math.round(n / 1048576)} MB`;

const tiempo = (seg: number) => {
    const d = Math.floor(seg / 86400);
    const h = Math.floor((seg % 86400) / 3600);
    const m = Math.floor((seg % 3600) / 60);
    return [d && `${d}d`, h && `${h}h`, `${m}m`].filter(Boolean).join(' ');
};

const barra = (pct: number) => {
    const lleno = Math.max(0, Math.min(10, Math.round(pct / 10)));
    return '█'.repeat(lleno) + '░'.repeat(10 - lleno);
};

export default {
    command: ['ping', 'p'],
    description: 'Velocidad de respuesta y estado del servidor',
    category: 'main',
    run: async ({ sock, chat, msg }: any) => {
        const inicio = Date.now();
        const enviado = await sock.sendMessage(chat, { text: '🏓 midiendo…' }, { quoted: msg });
        const ms = Date.now() - inicio;

        const cores = os.cpus().length || 1;
        const cpu = Math.min(100, Math.round((os.loadavg()[0] / cores) * 100));
        const ramTotal = os.totalmem();
        const ramUsada = ramTotal - os.freemem();
        const ramPct = Math.round((ramUsada / ramTotal) * 100);
        const proceso = process.memoryUsage().rss;

        const texto =
`🏓 *PONG*

⌯ velocidad
- respuesta : *${ms} ms*
- uptime bot : *${tiempo(process.uptime())}*
- uptime server : *${tiempo(os.uptime())}*

⌯ servidor
- cpu : ${barra(cpu)} *${cpu}%* (${cores} núcleos)
- ram : ${barra(ramPct)} *${ramPct}%* (${mb(ramUsada)} / ${mb(ramTotal)})
- bot : ${mb(proceso)}
- sistema : ${os.platform()} · node ${process.version}`;

        try {
            if (enviado?.key) return await sock.sendMessage(chat, { text: texto, edit: enviado.key });
        } catch {}
        return sock.sendMessage(chat, { text: texto }, { quoted: msg });
    }
};
