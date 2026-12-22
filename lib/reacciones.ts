const UA = 'SARA-BOT/1.0 (https://github.com/Gus-1337/SARA-BOT)';

const NEKOS = 'https://nekos.best/api/v2';
const PURRBOT = 'https://api.purrbot.site/v2/img/sfw';

const FUENTES_NEKOS = new Set([
    'hug', 'kiss', 'pat', 'slap', 'cuddle', 'tickle', 'poke', 'blush', 'cry', 'wave', 'smile', 'happy',
    'dance', 'bite', 'highfive', 'handhold', 'nom', 'feed', 'kick', 'punch', 'wink', 'think', 'stare',
    'shrug', 'thumbsup', 'sleep', 'yawn', 'facepalm', 'clap', 'salute', 'angry', 'pout', 'baka'
]);

const FUENTES_PURRBOT = new Set([
    'hug', 'kiss', 'pat', 'slap', 'cuddle', 'tickle', 'poke', 'blush', 'cry', 'smile', 'dance', 'bite', 'lick', 'pout'
]);

const cache = new Map<string, { buf: Buffer; ms: number }>();
const TTL = 10 * 60 * 1000;

const bajar = async (url: string): Promise<Buffer> => {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(25000) });
    if (!res.ok) throw new Error('descarga ' + res.status);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 5000) throw new Error('gif vacío');
    return buf;
};

const revivirGif = (buffer: Buffer): Buffer => {
    if (buffer.length < 5000 || buffer.subarray(0, 6).toString('ascii') !== 'GIF89a') return buffer;
    const copia = Buffer.from(buffer);
    copia.set([0x21, 0xFF, 0x0B], 6);
    return copia;
};

export const bajarReaccion = async (inter: string): Promise<Buffer> => {
    const key = inter.toLowerCase();
    const guardado = cache.get(key);
    if (guardado && Date.now() - guardado.ms < TTL) return guardado.buf;

    let buf: Buffer | null = null;
    let ultimoError = '';

    if (FUENTES_NEKOS.has(key)) {
        try {
            const res = await fetch(`${NEKOS}/${key}?amount=1`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) });
            const d: any = await res.json();
            const url = d?.results?.[0]?.url;
            if (url) buf = revivirGif(await bajar(url));
        } catch (e: any) {
            ultimoError = String(e?.message || e);
        }
    }

    if (!buf && FUENTES_PURRBOT.has(key)) {
        try {
            const res = await fetch(`${PURRBOT}/${key}/gif`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) });
            const d: any = await res.json();
            if (!d?.error && d?.link) buf = await bajar(d.link);
        } catch (e: any) {
            ultimoError = String(e?.message || e);
        }
    }

    if (!buf) throw new Error(ultimoError || 'no hay gif para esa reacción');

    cache.set(key, { buf, ms: Date.now() });
    if (cache.size > 40) cache.delete(cache.keys().next().value as string);
    return buf;
};

export const objetivoDe = (msg: any): string | null => {
    const ctx: any = (Object.values(msg?.message || {}).find((v: any) => v?.contextInfo) as any)?.contextInfo;
    return ctx?.participant || ctx?.mentionedJid?.[0] || null;
};

export const fraseDe = (inter: string, autor: string, objetivo: string | null): string => {
    const k = inter.toLowerCase();
    const conObjetivo: Record<string, string[]> = {
        hug: ['abraza con amor a', 'le da un abrazo fuerte a', 'envuelve en sus brazos a'],
        kiss: ['besa con cariño a', 'le da un beso a'],
        pat: ['le acaricia la cabeza a', 'le da mimos a'],
        slap: ['le da una cachetada a', 'abofetea a'],
        cuddle: ['se acurruca con', 'se acuesta junto a'],
        tickle: ['le hace cosquillas a', 'le da cosquillas a'],
        poke: ['le da un toquecito a', 'toca a'],
        bite: ['le da una mordida a', 'muerde a'],
        lick: ['le lame a', 'le pasa la lengua a'],
        highfive: ['choca los cinco con', 'le da un choque de manos a'],
        handhold: ['toma de la mano a', 'le agarra la mano a'],
        feed: ['le da de comer a', 'alimenta a'],
        kick: ['le suelta una patada a', 'patea a'],
        punch: ['le suelta un golpe a', 'golpea a'],
        wave: ['saluda a', 'le dice hola a'],
        wink: ['le guiña un ojo a', 'le hace ojitos a'],
        stare: ['mira fijamente a', 'se queda mirando a'],
        baka: ['le dice baka a', 'le llama tonto/a a'],
        nom: ['le da un mordisquito a', 'ñam a']
    };
    if (objetivo) {
        const lista = conObjetivo[k];
        const f = lista ? lista[Math.floor(Math.random() * lista.length)] : `le dedica ${k} a`;
        return `*${autor}* ${f} *${objetivo}*`;
    }
    const solas: Record<string, string[]> = {
        hug: ['se da un abrazo a sí mismo', 'se abraza'],
        kiss: ['se manda un beso', 'se besa a sí mismo'],
        pat: ['se acaricia la cabeza', 'se da mimos'],
        blush: ['se sonroja', 'se pone rojo/a'],
        cry: ['llora un montón', 'se pone a llorar'],
        happy: ['está feliz', 'salta de alegría'],
        smile: ['sonríe', 'esboza una sonrisa'],
        dance: ['se pone a bailar', 'baila sin parar'],
        sleep: ['se durmió', 'se fue a dormir'],
        think: ['se quedó pensando', 'está pensando'],
        yawn: ['bosteza', 'tiene sueño'],
        wave: ['saluda', 'dice hola'],
        wink: ['guiña un ojo', 'hace un guiño'],
        pout: ['hace pucheros', 'se enoja un poquito'],
        angry: ['está enojado/a', 'se calentó'],
        clap: ['aplaude', 'se pone a aplaudir'],
        salute: ['hace una reverencia militar', 'saluda'],
        shrug: ['se encoge de hombros', 'no sabe qué decir'],
        thumbsup: ['da un pulgar arriba', 'aprueba'],
        facepalm: ['se tapa la cara', 'hace facepalm'],
        stare: ['mira fijamente', 'se queda mirando'],
        nom: ['ñam ñam', 'está comiendo'],
        baka: ['dice baka', 'se siente tonto/a']
    };
    if (solas[k]) return `*${autor}* ${solas[k][Math.floor(Math.random() * solas[k].length)]}`;
    return `*${autor}* hace ${k}`;
};
