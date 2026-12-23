import { generateWAMessageFromContent, jidNormalizedUser } from '@whiskeysockets/baileys';
import { config } from '../../config.ts';
import { listaComandos } from '../../handler.ts';
import { resolverNumeros } from '../../lib/lid.ts';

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
    download: { nombre: 'Descargas', icono: '⬇' },
    tools: { nombre: 'Tools', icono: '⚙' },
    ia: { nombre: 'IA', icono: '✷' },
    stickers: { nombre: 'Stickers', icono: '✦' },
    admin: { nombre: 'Admin', icono: '⛨' },
    economy: { nombre: 'Economía', icono: '◆' },
    fun: { nombre: 'Diversión', icono: '❖' },
    game: { nombre: 'Juegos', icono: '▶' },
    anime: { nombre: 'Anime', icono: '✿' },
    owner: { nombre: 'Owner', icono: '♛' },
    otros: { nombre: 'Otros', icono: '▪' }
};

const infoDe = (cat: string) => INFO_CAT[cat] || { nombre: cat.charAt(0).toUpperCase() + cat.slice(1), icono: '▪' };

const corta = (texto: string, ancho = 40) => (texto.length > ancho ? texto.slice(0, ancho - 1) + '…' : texto);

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

const horaLima = () => new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Lima' });

const titulo = (t: string) => `✦ ─── ${t} ─── ✦`;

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
        const pie = `✕ - ${config.footer} </>`;

        if (carg && cats.has(carg)) {
            const cmds = cats.get(carg)!;
                        let txt = `${bloqueUsuario(pushName, numero, isOwner)}\n\n`;
            txt += `⌯ menu ${carg}\n`;
            for (const x of cmds) txt += `▢ ${p}${x.cmd}\n`;
            txt += `\n${pie}`;

            const botones = [{ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '◂ Menú', id: `${p}menu` }) }];
            const clasicos = [{ text: '◂ Menú', id: `${p}menu` }];
            return enviarMenu(sock, chat, msg, carg, txt, botones, clasicos, sender);
        }

        if (carg === 'all') {
            let txt = `hola *${pushName}* 👋\n\n${bloqueBot(p, total)}\n\n${bloqueUsuario(pushName, numero, isOwner)}\n\n`;
            for (const cat of orden) {
                txt += `⌯ menu ${cat}\n`;
                for (const x of cats.get(cat)!) txt += `▢ ${p}${x.cmd}\n`;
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
${['all', ...orden].map((c) => `• ${c}`).join('\n')}`;

        const filas = [
            { title: 'Lista de comandos', description: `${total} comandos`, id: `${p}menu all` },
            { title: 'Información del bot', description: 'Ping y estado', id: `${p}ping` },
            { title: 'Administración', description: 'Comandos de grupo', id: `${p}menu admin` }
        ];
        try {
            return await enviarListaClasica(sock, chat, txt, pie, filas);
        } catch (e: any) {
            console.log('[SARA] menu: lista clásica falló, mando botones:', String(e?.message || e).slice(0, 160));
        }
        const secciones = [{ title: 'Menú', rows: filas }];
        const botones = [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: 'Menu', sections: secciones }) }];
        const clasicos = [{ text: 'Menu', sections: secciones }];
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

async function enviarListaClasica(sock: any, chat: string, cuerpo: string, pie: string, filas: any[]) {
    const userJid = jidNormalizedUser(String(sock?.user?.id || ''));
    const contenido = {
        listMessage: {
            title: config.botName,
            description: cuerpo,
            buttonText: 'Menu',
            footerText: pie,
            listType: 1,
            sections: [{ title: 'Menú', rows: filas }]
        }
    };
    const full: any = generateWAMessageFromContent(chat, contenido, { userJid });
    await sock.relayMessage(chat, full.message, { messageId: full.key.id });
    console.log('[SARA] menu: lista clásica enviada', full.key.id);
    return full;
}
