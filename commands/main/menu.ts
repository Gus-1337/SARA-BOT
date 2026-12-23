import { config } from '../../config.ts';
import { listaComandos } from '../../handler.ts';

const IMAGEN_MENU = 'https://d0mwa043ankuvadx.public.blob.vercel-storage.com/nyx/XybE27Y.jpg';
const IMAGENES_CATEGORIA: Record<string, string> = {};

let cacheImagen: { url: string; buf: Buffer } | null = null;

const imagenDe = async (categoria?: string): Promise<Buffer | null> => {
    const url = (categoria && IMAGENES_CATEGORIA[categoria]) || IMAGEN_MENU;
    if (cacheImagen?.url === url) return cacheImagen.buf;
    try {
        const r = await fetch(url, {
            headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) SARA-BOT/1.0' },
            signal: AbortSignal.timeout(15000)
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length < 100) throw new Error('imagen vacía');
        cacheImagen = { url, buf };
        return buf;
    } catch (e: any) {
        console.log('[SARA] menu: no pude bajar la imagen:', String(e?.message || e).slice(0, 120));
        return null;
    }
};

const ORDEN = ['main', 'info', 'download', 'tools', 'ia', 'stickers', 'admin', 'economy', 'fun', 'game', 'anime', 'owner', 'otros'];

const INFO_CAT: Record<string, { nombre: string; icono: string }> = {
    main: { nombre: 'Main', icono: '◈' },
    info: { nombre: 'Info', icono: '◇' },
    download: { nombre: 'Download', icono: '⬇' },
    tools: { nombre: 'Tools', icono: '⚙' },
    ia: { nombre: 'AI', icono: '✷' },
    stickers: { nombre: 'Stickers', icono: '✦' },
    admin: { nombre: 'Admin', icono: '⛨' },
    economy: { nombre: 'Economy', icono: '◆' },
    fun: { nombre: 'Fun', icono: '❖' },
    game: { nombre: 'Games', icono: '▶' },
    anime: { nombre: 'Anime', icono: '✿' },
    owner: { nombre: 'Owner', icono: '♛' },
    otros: { nombre: 'Others', icono: '▪' }
};

const infoDe = (cat: string) => INFO_CAT[cat] || { nombre: cat.charAt(0).toUpperCase() + cat.slice(1), icono: '▪' };

const linea = (texto: string, ancho = 52) => texto.length > ancho ? texto.slice(0, ancho - 1) + '…' : texto;

const juntar = () => {
    const cats = new Map<string, { cmd: string; desc: string }[]>();
    let total = 0;
    for (const c of listaComandos()) {
        const cat = (c.category || 'otros').toLowerCase();
        const lista = Array.isArray(c.command) ? c.command.map(String) : [String(c.command)];
        const filas = cats.get(cat) || [];
        if (!filas.some((x) => x.cmd === lista[0])) {
            filas.push({ cmd: lista[0], desc: c.description || 'sin descripción' });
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
        const ancho = 27;

        if (carg && cats.has(carg)) {
            const cmds = cats.get(carg)!;
            const info = infoDe(carg);
            const titulo = `${info.icono} ${info.nombre.toUpperCase()}`;
            let txt = `╭─── ── ──────── ── ───╮\n`;
            txt += `   ${titulo}\n`;
            txt += `╰─── ── ──────── ── ───╯\n\n`;
            txt += `  ${cmds.length} comandos · prefijo ${p}\n\n`;
            for (const x of cmds) {
                txt += `  ▸ *${p}${x.cmd}*\n`;
                txt += `     ${linea(x.desc)}\n`;
            }
            txt += `\n╭─ ─────────────────────\n`;
            txt += `│  by ${config.devName}\n`;
            txt += `╰───────────────────────`;

            const botones = [{ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '◂ Volver al menú', id: `${p}menu` }) }];
            const clasicos = [{ text: '◂ Volver al menú', id: `${p}menu` }];
            const imagen = await imagenDe(carg);
            const enviar = (buf: Buffer | null) => sock.sendMessage(chat, {
                ...(buf ? { image: buf, caption: txt } : { text: txt }),
                footer: pie,
                interactiveButtons: botones,
                buttons: clasicos
            }, { quoted: msg });

            try {
                return await enviar(imagen);
            } catch (e: any) {
                console.log('[SARA] menu con imagen falló:', String(e?.message || e).slice(0, 160));
                return await enviar(null);
            }
        }

        if (carg === 'all') {
            let txt = `╭───── ⋆ ✦ ⋆ ─────╮\n     S A R A - B O T\n     menú completo\n╰───── ⋆ ✦ ⋆ ─────╯\n\n`;
            txt += `  ▸ creador   ${config.devName}\n`;
            txt += `  ▸ comandos  ${total}\n`;
            txt += `  ▸ prefijo   ${p}\n\n`;
            for (const cat of orden) {
                const info = infoDe(cat);
                txt += `╭─ ${info.icono} ${info.nombre.toUpperCase()} ${'─'.repeat(Math.max(3, ancho - info.nombre.length))}\n`;
                for (const x of cats.get(cat)!) {
                    txt += `│  ▸ ${p}${x.cmd}\n`;
                    txt += `│     ${linea(x.desc)}\n`;
                }
                txt += `╰───────────────────────────\n\n`;
            }
            txt += `  ✦ ${pie} · by ${config.devName}`;

            const imagen = await imagenDe('main');
            try {
                if (!imagen) throw new Error('sin imagen');
                return await sock.sendMessage(chat, { image: imagen, caption: txt }, { quoted: msg });
            } catch (e: any) {
                console.log('[SARA] menu all sin imagen:', String(e?.message || e).slice(0, 160));
                return await sock.sendMessage(chat, { text: txt }, { quoted: msg });
            }
        }

        const hora = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
        const rows = [
            { title: '✦  TODO EL MENU', description: `Ver los ${total} comandos`, id: `${p}menu all` },
            ...orden.map((c) => ({ title: `${infoDe(c).icono}  ${infoDe(c).nombre}`, description: `${cats.get(c)!.length} comandos`, id: `${p}menu ${c}` }))
        ];

        const txt =
`╭───── ⋆ ✦ ⋆ ─────╮
     S A R A - B O T
╰───── ⋆ ✦ ⋆ ─────╯

  hola, ${pushName}

  ▸ creador   ${config.devName}
  ▸ hora      ${hora}
  ▸ comandos  ${total}
  ▸ prefijo   ${p}

╭─ ◈ CATEGORIAS ────────────
│  ▸ abre la lista de abajo
╰───────────────────────────
  ✦ ${pie} · by ${config.devName}`;

        const botones = [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: 'Abrir categorías', sections: [{ title: 'Categorías · ' + config.botName, highlight_label: config.botName, rows }] }) }];
        const clasicos = [{ text: 'Abrir categorías', sections: [{ title: 'Categorías · ' + config.botName, rows }] }];
        const imagen = await imagenDe();

        const enviar = (buf: Buffer | null) => sock.sendMessage(chat, {
            ...(buf ? { image: buf, caption: txt } : { text: txt }),
            footer: pie,
            mentions: [sender || chat],
            interactiveButtons: botones,
            buttons: clasicos
        }, { quoted: msg });

        try {
            return await enviar(imagen);
        } catch (e: any) {
            console.log('[SARA] menu principal falló con imagen:', String(e?.message || e).slice(0, 160));
            return await enviar(null);
        }
    }
};
