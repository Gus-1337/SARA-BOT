import { config } from '../../config.ts';
import { listaComandos } from '../../handler.ts';

const ORDEN = ['main', 'info', 'download', 'tools', 'ia', 'stickers', 'admin', 'economy', 'fun', 'game', 'anime', 'owner', 'otros'];

const INFO_CAT: Record<string, { nombre: string; emoji: string }> = {
    main: { nombre: 'Main', emoji: '🌸' },
    info: { nombre: 'Info', emoji: '💮' },
    download: { nombre: 'Download', emoji: '🎀' },
    tools: { nombre: 'Tools', emoji: '🌷' },
    ia: { nombre: 'AI', emoji: '🤖' },
    stickers: { nombre: 'Stickers', emoji: '✨' },
    admin: { nombre: 'Admin', emoji: '🛡️' },
    economy: { nombre: 'Economy', emoji: '💸' },
    fun: { nombre: 'Fun', emoji: '💕' },
    game: { nombre: 'Games', emoji: '🎮' },
    anime: { nombre: 'Anime', emoji: '🦋' },
    owner: { nombre: 'Owner', emoji: '👑' },
    otros: { nombre: 'Others', emoji: '🌺' }
};

const infoDe = (cat: string) => INFO_CAT[cat] || { nombre: cat.charAt(0).toUpperCase() + cat.slice(1), emoji: '🌺' };

const juntar = () => {
    const cats = new Map<string, { cmd: string; desc: string }[]>();
    let total = 0;
    for (const c of listaComandos()) {
        const cat = (c.category || 'otros').toLowerCase();
        const lista = Array.isArray(c.command) ? c.command.map(String) : [String(c.command)];
        const filas = cats.get(cat) || [];
        if (!filas.some((x) => x.cmd === lista[0])) {
            filas.push({ cmd: lista[0], desc: c.description || 'Sin descripción' });
            total++;
        }
        cats.set(cat, filas);
    }
    const orden = [...cats.keys()].sort((a, b) => {
        const ia = ORDEN.indexOf(a), ib = ORDEN.indexOf(b);
        return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || a.localeCompare(b);
    });
    return { cats, orden, total };
};

export default {
    command: ['menu', 'help', 'ayuda'],
    description: 'Lista de comandos por categoría',
    category: 'main',
    run: async ({ sock, msg, chat, args, usedPrefix, pushName, sender }: any) => {
        const p = usedPrefix || config.prefix;
        const { cats, orden, total } = juntar();
        const carg = String(args[0] || '').toLowerCase();
        const pie = config.footer;

        if (carg && cats.has(carg)) {
            const cmds = cats.get(carg)!;
            const info = infoDe(carg);
            let txt = `｡･:*˚:✧｡ ${info.emoji} ${info.nombre.toUpperCase()} ｡✧:˚*･｡\n╭───────────────\n`;
            txt += `│ • Total: ${cmds.length} comandos\n`;
            txt += `╰───────────────\n\n`;
            for (const x of cmds) txt += `> ♡ ${p}${x.cmd} — ${x.desc}\n`;
            txt += `\n╰─ By ${config.devName}`;

            const botones = [{ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '🏠 Menú', id: `${p}menu` }) }];
            const clasicos = [{ text: '🏠 Menú', id: `${p}menu` }];
            const imagen = config.banners?.[carg] || config.banner;
            const enviar = (conImagen: boolean) => sock.sendMessage(chat, {
                ...(conImagen && imagen ? { image: { url: imagen }, caption: txt } : { text: txt }),
                footer: pie,
                interactiveButtons: botones,
                buttons: clasicos
            }, { quoted: msg });

            try {
                return await enviar(true);
            } catch {
                return await enviar(false);
            }
        }

        if (carg === 'all') {
            let txt = `ꕤ ───── ✧ ⋆｡°✩ ✧ ───── ꕤ\n      ꒰ *MENÚ COMPLETO* ꒱ ♡\nꕤ ───── ✧ ⋆｡°✩ ✧ ───── ꕤ\n\n`;
            txt += `╭┈ ↷ ୨୧\n│ ❀ 𝓞𝔀𝓷𝓮𝓻 » ${config.devName} ♡\n│ ⟡ Comandos » ${total} ⋆\n│ ✧ Prefijo » ( ${p} )\n╰──── ✧ ⋆｡°✩ ✧ ────⋆\n\n`;
            for (const cat of orden) {
                const info = infoDe(cat);
                txt += `ꕤ ── ✧ 『 ${info.emoji} ${info.nombre.toUpperCase()} 』 ✧ ── ꕤ\n\n`;
                for (const x of cats.get(cat)!) txt += `⟡ *${p}${x.cmd}*\n> ✦ ${x.desc}\n\n`;
            }
            txt += `ꕤ ── ✧ ⋆｡°✩ ✧ ── ꕤ\n> ✧ ${pie} · by ${config.devName} ✧`;

            const imagen = config.banners?.['main'] || config.banner;
            try {
                return await sock.sendMessage(chat, { image: { url: imagen }, caption: txt }, { quoted: msg });
            } catch {
                return await sock.sendMessage(chat, { text: txt }, { quoted: msg });
            }
        }

        const hora = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
        const rows = [
            { title: '📋 TODO EL MENU', description: `Ver los ${total} comandos`, id: `${p}menu all` },
            ...orden.map((c) => ({ title: `${infoDe(c).emoji} ${infoDe(c).nombre}`, description: `${cats.get(c)!.length} comandos`, id: `${p}menu ${c}` }))
        ];

        const txt =
`｡･:*˚:✧｡ MENU ${config.botName} ｡✧:˚*･｡
╭─〔 Hola ${pushName} 〕─
│ ✧ Creador: ${config.devName}
│ ✧ Hora: ${hora}
│ ✧ Total: ${total} cmds
│ ✧ Prefijo: ( ${p} )
│ ✧ By ${config.devName}
╰───────────────
> Selecciona una categoría`;

        const botones = [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: 'Ver Categorías', sections: [{ title: 'Categorías ' + config.botName, highlight_label: config.botName, rows }] }) }];
        const clasicos = [{ text: 'Ver Categorías', sections: [{ title: 'Categorías ' + config.botName, rows }] }];
        const imagen = config.banner;

        const enviar = (conImagen: boolean) => sock.sendMessage(chat, {
            ...(conImagen && imagen ? { image: { url: imagen }, caption: txt } : { text: txt }),
            footer: pie,
            mentions: [sender || chat],
            interactiveButtons: botones,
            buttons: clasicos
        }, { quoted: msg });

        try {
            return await enviar(true);
        } catch {
            return await enviar(false);
        }
    }
};
