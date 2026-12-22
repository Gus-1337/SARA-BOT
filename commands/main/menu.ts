import { config } from '../../config.ts';
import { listaComandos } from '../../handler.ts';

export default {
    command: ['menu', 'help', 'ayuda'],
    description: 'Muestra la lista de comandos',
    category: 'main',
    run: async ({ reply, usedPrefix, pushName }: any) => {
        const porCategoria = new Map<string, string[]>();
        for (const cmd of listaComandos()) {
            const cat = cmd.category || 'otros';
            const alias = Array.isArray(cmd.command) ? cmd.command[0] : cmd.command;
            const fila = `  ◦ *${usedPrefix}${alias}* — ${cmd.description || 'sin descripción'}`;
            porCategoria.set(cat, [...(porCategoria.get(cat) || []), fila]);
        }
        let texto = `╭─〔 *${config.botName}* 〕\n│ Hola ${pushName} 👋\n`;
        for (const [cat, filas] of porCategoria) {
            texto += `│\n│ ✦ *${cat.toUpperCase()}*\n${filas.join('\n')}\n`;
        }
        texto += `╰─〔 ${config.footer} 〕`;
        return reply(texto);
    }
};
