import { config } from '../../config.ts';
import { listaComandos } from '../../handler.ts';
import { resolverNumeros } from '../../lib/lid.ts';

const IMAGEN_MENU = 'https://d0mwa043ankuvadx.public.blob.vercel-storage.com/nyx/XybE27Y.jpg';
const IMAGENES_CATEGORIA: Record<string, string> = {};

const cacheImagen = new Map<string, Buffer>();

const imagenDe = async (categoria?: string): Promise<Buffer | null> => {
    const url = (categoria && IMAGENES_CATEGORIA[categoria]) || IMAGEN_MENU;
    if (cacheImagen.has(url)) return cacheImagen.get(url)!;
    try {
        const r = await fetch(url, {
            headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) SARA-BOT/1.0' },
            signal: AbortSignal.timeout(15000)
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length < 100) throw new Error('imagen vacía');
        cacheImagen.set(url, buf);
        return buf;
    } catch (e: any) {
        console.log('[SARA] menu: no pude bajar la imagen:', String(e?.message || e).slice(0, 120));
        return null;
    }
};

const ORDEN = ['main', 'info', 'download', 'tools', 'ia', 'stickers', 'admin', 'economy', 'fun', 'game', 'anime', 'owner', 'otros'];

const INFO_CAT: Record<string, { nombre: string; icono: string }> = {
    main: { nombre: 'MAIN', icono: '✦' },
    info: { nombre: 'INFO', icono: '◇' },
    download: { nombre: 'DESCARGAS', icono: '⬇' },
    tools: { nombre: 'HERRAMIENTAS', icono: '⚙' },
    ia: { nombre: 'IA', icono: '✷' },
    stickers: { nombre: 'STICKERS', icono: '❁' },
    admin: { nombre: 'ADMIN', icono: '⛨' },
    economy: { nombre: 'ECONOMÍA', icono: '◆' },
    fun: { nombre: 'DIVERSIÓN', icono: '❖' },
    game: { nombre: 'JUEGOS', icono: '▶' },
    anime: { nombre: 'ANIME', icono: '✿' },
    owner: { nombre: 'OWNER', icono: '♛' },
    otros: { nombre: 'OTROS', icono: '▪' }
};

const infoDe = (cat: string) => INFO_CAT[cat] || { nombre: cat.toUpperCase(), icono: '▪' };

const juntar = () => {
    const cats = new Map<string, string[]>();
    let total = 0;
    for (const c of listaComandos()) {
        const cat = (c.category || 'otros').toLowerCase();
        const cmd = (Array.isArray(c.command) ? c.command[0] : c.command) as string;
        const lista = cats.get(cat) || [];
        if (!lista.includes(String(cmd))) {
            lista.push(String(cmd));
            total++;
        }
        cats.set(cat, lista);
    }
    const orden = [...cats.keys()].sort((a, b) => {
        const ia = ORDEN.indexOf(a), ib = ORDEN.indexOf(b);
        return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || a.localeCompare(b);
    });
    return { cats, orden, total };
};

const horaLima = () => new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Lima' });

const cajaCategoria = (icono: string, nombre: string, cantidad: number) =>
`╭─────────────────
│ ${icono} *${nombre}*
│ ${cantidad} comandos
╰─────────────────`;

const bloqueBot = (p: string, total: number) => `⌯ info del bot:
- nombre : *${config.botName}*
- creador : *${config.devName}*
- prefijo : \`${p}\`
- comandos : *${total}*
- hora : *${horaLima()}*`;

const bloqueUsuario = (nombre: string, numero: string, dueno: boolean) => `⌯ info del usuario:
- nombre : *${nombre}*
- número : *${numero}*
- estado : *${dueno ? 'dueño' : 'usuario'}*`;

const numeroDe = (sender: string) => String(sender || '').split('@')[0].split(':')[0];

export default {
    command: ['menu', 'help', 'ayuda'],
    description: 'Lista de comandos por categoría',
    category: 'main',
    run: async ({ sock, msg, chat, args, usedPrefix, pushName, sender, isOwner }: any) => {
        const p = usedPrefix || config.prefix;
        const { numeros } = await resolverNumeros(sock, msg, chat).catch(() => ({ numeros: [] as string[] }));
        const numero = numeros.find((n) => n.length <= 13) || numeroDe(sender);
        const { cats, orden, total } = juntar();
        const carg = String(args[0] || '').toLowerCase();
        const pie = `✦ ${config.footer} · by ${config.devName}`;

        if (carg && cats.has(carg)) {
            const info = infoDe(carg);
            let txt = `${cajaCategoria(info.icono, info.nombre, cats.get(carg)!.length)}\n\n`;
            for (const cmd of cats.get(carg)!) txt += `  ${info.icono} ${p}${cmd}\n`;
            txt += `\n${pie}`;

            const botones = [{ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '◂ Volver al menú', id: `${p}menu` }) }];
            const clasicos = [{ text: '◂ Volver al menú', id: `${p}menu` }];
            return enviarMenu(sock, chat, msg, carg, txt, botones, clasicos, sender);
        }

        if (carg === 'all') {
            let txt = `hola *${pushName}* 👋\n\n${bloqueBot(p, total)}\n\n${bloqueUsuario(pushName, numero, isOwner)}\n\n`;
            for (const cat of orden) {
                const info = infoDe(cat);
                txt += `${cajaCategoria(info.icono, info.nombre, cats.get(cat)!.length)}\n`;
                for (const cmd of cats.get(cat)!) txt += `  ${info.icono} ${p}${cmd}\n`;
                txt += '\n';
            }
            txt += pie;
            return enviarMenu(sock, chat, msg, 'main', txt, [], [], sender);
        }

        const txt =
`hola *${pushName}* 👋

${bloqueBot(p, total)}

${bloqueUsuario(pushName, numero, isOwner)}

⌯ categorías
${['all', ...orden].map((c) => `• ${c}`).join('\n')}

${pie}`;

        const rows = [
            { title: '✦  Menú completo', description: `Ver los ${total} comandos`, id: `${p}menu all` },
            ...orden.map((c) => ({ title: `${infoDe(c).icono}  ${infoDe(c).nombre}`, description: `${cats.get(c)!.length} comandos`, id: `${p}menu ${c}` }))
        ].slice(0, 10);
        const botones = [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: 'Abrir categorías', sections: [{ title: config.botName, highlight_label: config.botName, rows }] }) }];
        const clasicos = [{ text: 'Abrir categorías', sections: [{ title: config.botName, rows }] }];
        return enviarMenu(sock, chat, msg, undefined, txt, botones, clasicos, sender);
    }
};

async function enviarMenu(sock: any, chat: string, msg: any, categoria: string | undefined, txt: string, botones: any[], clasicos: any[], sender: string) {
    const imagen = await imagenDe(categoria);
    const base = { footer: config.footer, mentions: [sender || chat] };
    const intentos: (() => Promise<any>)[] = [];

    if (imagen && botones.length) intentos.push(() => sock.sendMessage(chat, { ...base, image: imagen, caption: txt, interactiveButtons: botones, buttons: clasicos }, { quoted: msg }));
    if (imagen) intentos.push(() => sock.sendMessage(chat, { ...base, image: imagen, caption: txt }, { quoted: msg }));
    if (botones.length) intentos.push(() => sock.sendMessage(chat, { ...base, text: txt, interactiveButtons: botones, buttons: clasicos }, { quoted: msg }));
    intentos.push(() => sock.sendMessage(chat, { text: txt }, { quoted: msg }));

    let ultimo: any = null;
    for (const intento of intentos) {
        try {
            return await intento();
        } catch (e: any) {
            ultimo = e;
            console.log('[SARA] menu: envío falló, pruebo otra forma:', String(e?.message || e).slice(0, 160));
        }
    }
    throw ultimo;
}
