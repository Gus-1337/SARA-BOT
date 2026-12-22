import { ajustesDe, cabecera } from '../../lib/grupos.ts';

export default {
    command: ['ajustes', 'config', 'grupo'],
    description: 'Muestra los ajustes del grupo',
    category: 'admin',
    group: true,
    run: async ({ chat, reply }: any) => {
        const a = ajustesDe(chat);
        const fila = (n: string, v: any) => `  ▸ ${n}: ${v ? '✓ activado' : '✗ desactivado'}`;
        return reply(
`${cabecera('AJUSTES DEL GRUPO')}

${fila('welcome', a.welcome)}
${fila('bye', a.bye)}
${fila('antilink', a.antilink)}
${fila('antispam', a.antispam)}
${fila('antitoxic', a.antitoxic)}
${fila('antidelete', a.antidelete)}
${fila('bot', a.bot === false ? false : true)}
${fila('mute', a.mute)}`
        );
    }
};
