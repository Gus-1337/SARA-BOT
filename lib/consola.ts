import chalk from 'chalk';

chalk.level = 3;

const CIAN = chalk.hex('#00E5FF');
const ROSA = chalk.hex('#FF4FD8');
const VIOLETA = chalk.hex('#A97BFF');
const BLANCO = chalk.white;
const GRIS = chalk.hex('#7A8899');
const VERDE = chalk.hex('#5CFF9D');
const AMARILLO = chalk.hex('#FFD166');
const ROJO = chalk.hex('#FF5C7A');

const LETRAS: Record<string, string[]> = {
    ' ': ['        ', '        ', '        ', '        ', '        '],
    S: ['███████╗', '██╔════╝', '███████╗', '╚════██║', '███████║'],
    A: [' █████╗ ', '██╔══██╗', '███████║', '██╔══██║', '██║  ██║'],
    R: ['██████╗ ', '██╔══██╗', '██████╔╝', '██╔══██╗', '██║  ██║'],
    B: ['██████╗ ', '██╔══██╗', '██████╔╝', '██╔══██╗', '██████╔╝'],
    O: [' ██████╗ ', '██╔═══██╗', '██║   ██║', '██║   ██║', '╚██████╔╝'],
    T: ['████████╗', '╚══██╔══╝', '   ██║   ', '   ██║   ', '   ██║   '],
    '-': ['        ', '        ', '  ████  ', '        ', '        ']
};

const GRADIENTE = ['#00E5FF', '#3DC8FF', '#7BA8FF', '#B48CFF', '#E07BFF', '#FF4FD8'];

export const dibujarLogo = (texto: string): string => {
    const filas = ['', '', '', '', ''];
    for (const letra of texto.toUpperCase().replace(/-/g, ' ')) {
        const forma = LETRAS[letra] || ['        ', '        ', '        ', '        ', '        '];
        for (let i = 0; i < 5; i++) filas[i] += forma[i];
    }
    return filas
        .map((fila, i) => {
            const color = chalk.hex(GRADIENTE[Math.min(GRADIENTE.length - 1, i)]);
            return '   ' + color.bold(fila);
        })
        .join('\n');
};

export const banner = (nombre: string, pie: string): string => {
    const linea = CIAN('   ─────────────────────────────────────');
    return (
        '\n' + dibujarLogo(nombre) + '\n' +
        linea + '\n' +
        '   ' + ROSA.bold(pie) + '\n' +
        linea + '\n'
    );
};

const hora = (): string => new Date().toLocaleTimeString('es-PE', { hour12: false });

const etiqueta = (texto: string, color: any): string => color.bold(`[${texto}]`);

export const log = {
    info: (texto: string) => console.log(`${GRIS(hora())} ${etiqueta('SARA', VIOLETA)} ${BLANCO(texto)}`),
    ok: (texto: string) => console.log(`${GRIS(hora())} ${etiqueta('OK', VERDE)} ${VERDE(texto)}`),
    warn: (texto: string) => console.log(`${GRIS(hora())} ${etiqueta('AVISO', AMARILLO)} ${AMARILLO(texto)}`),
    error: (texto: string) => console.log(`${GRIS(hora())} ${etiqueta('ERROR', ROJO)} ${ROJO(texto)}`)
};

export const caja = (titulo: string, filas: Array<[string, string]>): void => {
    const ancho = Math.max(titulo.length, ...filas.map(([k, v]) => k.length + v.length + 2));
    const techo = CIAN.bold('╭─ ' + ROSA.bold(titulo) + ' ' + CIAN.bold('─'.repeat(Math.max(2, ancho - titulo.length - 1))) + '╮');
    const piso = CIAN.bold('╰' + '─'.repeat(ancho + 3) + '╯');
    const cuerpo = filas
        .map(([k, v]) => `${CIAN.bold('│')} ${VIOLETA(k + ':')} ${BLANCO(v)} ${CIAN.bold('│')}`)
        .join('\n');
    console.log(techo + '\n' + cuerpo + '\n' + piso);
};

const NOMBRES: Record<string, string> = {
    conversation: 'Texto',
    extendedTextMessage: 'Texto',
    imageMessage: 'Imagen',
    videoMessage: 'Video',
    audioMessage: 'Audio',
    stickerMessage: 'Sticker',
    documentMessage: 'Documento',
    locationMessage: 'Ubicacion',
    contactMessage: 'Contacto',
    buttonsResponseMessage: 'Boton',
    listResponseMessage: 'Lista',
    reactionMessage: 'Reaccion'
};

const IGNORADOS = new Set(['protocolMessage', 'senderKeyDistributionMessage', 'keepAliveMessage', 'pollUpdateMessage']);

const tipoDe = (msg: any): string => {
    const claves = Object.keys(msg?.message || {}).filter((k) => k !== 'messageContextInfo');
    const clave = claves[0] || '';
    if (NOMBRES[clave]) return NOMBRES[clave];
    const limpio = clave.replace(/Message$/i, '');
    return limpio ? limpio.charAt(0).toUpperCase() + limpio.slice(1) : 'Otro';
};

const cuerpoDe = (msg: any): string => {
    const m = msg?.message || {};
    return String(m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || m.videoMessage?.caption || '').trim();
};

export const logMensaje = (msg: any, esComando: string | null): void => {
    const claves = Object.keys(msg?.message || {});
    const clave = claves.find((k) => k !== 'messageContextInfo') || '';
    if (IGNORADOS.has(clave)) return;

    const chat = String(msg?.key?.remoteJid || '');
    const esGrupo = chat.endsWith('@g.us');
    const quien = String(msg?.key?.participant || chat).split('@')[0];
    const nombre = String(msg?.pushName || 'Usuario');
    const tipo = tipoDe(msg);
    const texto = cuerpoDe(msg);

    console.log(
        CIAN.bold('╭───────────────────────────···') + '\n' +
        `${CIAN.bold('│')} ${ROSA('Chat:')} ${BLANCO(esGrupo ? 'Grupo' : 'Privado')} ${GRIS(chat)}\n` +
        `${CIAN.bold('│')} ${ROSA('Usuario:')} ${BLANCO(nombre)} ${GRIS('+' + quien)}\n` +
        `${CIAN.bold('│')} ${ROSA('Tipo:')} ${BLANCO(tipo)}${esComando ? '  ' + VIOLETA('→ ' + esComando) : ''}\n` +
        CIAN.bold('╰───────────────────────────···') +
        (texto ? '\n  ' + GRIS(texto) : '')
    );
};
