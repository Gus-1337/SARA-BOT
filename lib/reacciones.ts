const STELLAR = 'https://api.stellarwa.xyz';
const KEY = 'proyectsV2';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

export const INTERACCIONES: Record<string, string> = {
    hug: 'hug', abrazo: 'hug',
    kiss: 'kiss', beso: 'kiss',
    kisscheek: 'kisscheek', besomejilla: 'kisscheek',
    pat: 'pat', mimos: 'pat', carino: 'pat',
    cuddle: 'cuddle', acurrucar: 'cuddle',
    slap: 'slap', cachetada: 'slap',
    punch: 'punch', golpe: 'punch',
    bite: 'bite', morder: 'bite',
    lick: 'lick', lamer: 'lick',
    wave: 'wave', saludar: 'wave',
    wink: 'wink', guino: 'wink',
    smile: 'smile', sonreir: 'smile',
    happy: 'happy', feliz: 'happy',
    laugh: 'laugh', reir: 'laugh',
    cry: 'cry', llorar: 'cry',
    sad: 'sad', triste: 'sad',
    angry: 'angry', enojado: 'angry',
    blush: 'blush', sonrojarse: 'blush',
    shy: 'shy', timido: 'shy',
    pout: 'pout', puchero: 'pout',
    bleh: 'bleh',
    bonk: 'bonk', coscorron: 'bonk',
    boop: 'boop',
    highfive: 'highfive', chocala: 'highfive',
    handhold: 'handhold', tomarmanos: 'handhold',
    tickle: 'tickle', cosquillas: 'tickle',
    poke: 'poke', tocar: 'poke',
    snuggle: 'snuggle',
    blowkiss: 'blowkiss', besoaire: 'blowkiss',
    dance: 'dance', bailar: 'dance',
    sleep: 'sleep', dormir: 'sleep',
    eat: 'eat', comer: 'eat',
    coffee: 'coffee', cafe: 'coffee',
    think: 'think', pensar: 'think',
    stare: 'stare', mirar: 'stare',
    run: 'run', correr: 'run',
    jump: 'jump', saltar: 'jump',
    scared: 'scared', asustado: 'scared',
    smug: 'smug',
    nope: 'nope', no: 'nope',
    push: 'push', empujar: 'push',
    kill: 'kill', matar: 'kill',
    sing: 'sing', cantar: 'sing',
    gaming: 'gaming', jugar: 'gaming',
    draw: 'draw', dibujar: 'draw',
    call: 'call', llamar: 'call',
    cook: 'cook', cocinar: 'cook',
    study: 'study', estudiar: 'study',
    celebrate: 'celebrate', celebrar: 'celebrate',
    salute: 'salute', saludar2: 'salute',
    bow: 'bow', reverencia: 'bow',
    pose: 'pose',
    flex: 'flex',
    scold: 'scold', regañar: 'scold',
    tease: 'tease', molestar: 'tease',
    jealous: 'jealous', celoso: 'jealous',
    apologize: 'apologize', disculpa: 'apologize',
    picnic: 'picnic',
    pillowfight: 'pillowfight',
    fistbump: 'fistbump', puno: 'fistbump',
    piggyback: 'piggyback', caballito: 'piggyback',
    sharefood: 'sharefood', compartir: 'sharefood',
    protect: 'protect', proteger: 'protect',
    peek: 'peek', asomarse: 'peek',
    comfort: 'comfort', consolar: 'comfort',
    curious: 'curious', curioso: 'curious',
    sniff: 'sniff', oler: 'sniff',
    trip: 'trip', tropezar: 'trip',
    sneeze: 'sneeze', estornudar: 'sneeze',
    sick: 'sick', enfermo: 'sick',
    scrub: 'scrub', fregar: 'scrub',
    psycho: 'psycho',
    lewd: 'lewd',
    yawn: 'yawn', bostezar: 'yawn',
    talk: 'talk', hablar: 'talk',
    spin: 'spin', girar: 'spin',
    tiptoe: 'tiptoe',
    whip: 'whip',
    facepalm: 'facepalm',
    kicked: 'kicked', patada: 'kicked',
    dramatic: 'dramatic',
    clap: 'clap', aplaudir: 'clap',
    drunk: 'drunk', borracho: 'drunk',
    cold: 'cold', frio: 'cold',
    heat: 'heat', calor: 'heat',
    scream: 'scream', gritar: 'scream',
    bath: 'bath', bano: 'bath',
    cringe: 'cringe',
    love: 'love', amor: 'love',
    seduce: 'seduce', seducir: 'seduce',
    spit: 'spit', escupir: 'spit',
    step: 'step', pisar: 'step',
    walk: 'walk', caminar: 'walk',
    bully: 'bully', molestar2: 'bully',
    handhold2: 'handhold'
};

const cache = new Map<string, { buf: Buffer; ms: number }>();
const TTL = 10 * 60 * 1000;

export const bajarReaccion = async (inter: string): Promise<Buffer> => {
    const guardado = cache.get(inter);
    if (guardado && Date.now() - guardado.ms < TTL) return guardado.buf;
    const res = await fetch(`${STELLAR}/sfw/interaction?inter=${encodeURIComponent(inter)}&key=${KEY}`, {
        headers: { 'User-Agent': UA },
        signal: AbortSignal.timeout(25000)
    });
    if (!res.ok) throw new Error('la api respondió ' + res.status);
    const tipo = res.headers.get('content-type') || '';
    if (/json/i.test(tipo)) {
        const d: any = await res.json();
        throw new Error(d?.message || 'reacción no disponible');
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 5000) throw new Error('video vacío');
    cache.set(inter, { buf, ms: Date.now() });
    if (cache.size > 40) cache.delete(cache.keys().next().value as string);
    return buf;
};

export const objetivoDe = (msg: any): string | null => {
    const ctx: any = (Object.values(msg?.message || {}).find((v: any) => v?.contextInfo) as any)?.contextInfo;
    return ctx?.participant || ctx?.mentionedJid?.[0] || null;
};

const FRASES: Record<string, string[]> = {
    hug: ['abraza con amor a', 'le da un abrazo fuerte a', 'envuelve en sus brazos a'],
    kiss: ['besa con cariño a', 'le da un beso a'],
    kisscheek: ['le da un beso en la mejilla a', 'besa la mejilla de'],
    pat: ['le acaricia la cabeza a', 'le da mimos a'],
    cuddle: ['se acurruca con', 'se acuesta junto a'],
    slap: ['le da una cachetada a', 'abofetea a'],
    punch: ['le suelta un golpe a', 'golpea a'],
    bite: ['le da una mordida a', 'muerde a'],
    lick: ['le lame a', 'le pasa la lengua a'],
    wave: ['saluda a', 'le dice hola a'],
    wink: ['le guiña un ojo a', 'le hace ojitos a'],
    highfive: ['choca los cinco con', 'le da un choque de manos a'],
    handhold: ['toma de la mano a', 'le agarra la mano a'],
    tickle: ['le hace cosquillas a', 'le da cosquillas a'],
    poke: ['le da un toquecito a', 'toca a'],
    blowkiss: ['le manda un beso a', 'le lanza un besito a'],
    scold: ['regaña a', 'le llama la atención a'],
    tease: ['molesta a', 'le hace bromas a'],
    protect: ['protege a', 'cuida a'],
    piggyback: ['lleva a caballito a', 'se echa encima a'],
    sharefood: ['comparte su comida con', 'le da de su comida a'],
    fistbump: ['choca el puño con', 'le da un puño a'],
    bully: ['molesta a', 'fastidia a'],
    kicked: ['le pega una patada a', 'patea a'],
    kill: ['derrota a', 'acaba con'],
    pillowfight: ['le lanza una almohada a', 'pelea con almohadas contra'],
    push: ['empuja a', 'le da un empujón a'],
    spit: ['le escupe a'],
    step: ['le pisa el pie a']
};

const SOLO: Record<string, string[]> = {
    hug: ['se da un abrazo a sí mismo', 'se abraza'],
    kiss: ['se manda un beso', 'se besa a sí mismo'],
    pat: ['se acaricia la cabeza', 'se da mimos'],
    blush: ['se sonroja', 'se pone rojo/a'],
    cry: ['llora un montón', 'se pone a llorar'],
    sad: ['está triste', 'se pone melancólico/a'],
    happy: ['está feliz', 'salta de alegría'],
    laugh: ['se ríe a carcajadas', 'no para de reír'],
    smile: ['sonríe', 'esboza una sonrisa'],
    dance: ['se pone a bailar', 'baila sin parar'],
    sleep: ['se durmió', 'se fue a dormir'],
    eat: ['está comiendo', 'se está comiendo algo'],
    think: ['se quedó pensando', 'está pensando'],
    yawn: ['bosteza', 'tiene sueño'],
    wave: ['saluda', 'dice hola'],
    wink: ['guiña un ojo', 'hace un guiño'],
    shy: ['está tímido/a', 'se pone tímido/a'],
    pout: ['hace pucheros', 'se enoja un poquito'],
    angry: ['está enojado/a', 'se calentó'],
    scared: ['se asustó', 'está con miedo'],
    smug: ['se siente superior', 'sonríe con suficiencia'],
    nervous: ['está nervioso/a'],
    bored: ['está aburrido/a'],
    coffee: ['se toma un café', 'está tomando café'],
    cook: ['está cocinando', 'se puso a cocinar'],
    study: ['está estudiando', 'se puso a estudiar'],
    gaming: ['está jugando', 'se puso a jugar'],
    sing: ['se pone a cantar', 'está cantando'],
    draw: ['está dibujando', 'se puso a dibujar'],
    run: ['sale corriendo', 'se fue corriendo'],
    jump: ['pega un salto', 'salta de emoción'],
    drink: ['está tomando algo']
};

export const fraseDe = (inter: string, autor: string, objetivo: string | null): string => {
    if (objetivo) {
        const lista = FRASES[inter];
        if (lista) {
            const f = lista[Math.floor(Math.random() * lista.length)];
            return `*${autor}* ${f} *${objetivo}*`;
        }
        return `*${autor}* le dedica ${inter} a *${objetivo}*`;
    }
    const lista = SOLO[inter];
    if (lista) {
        const f = lista[Math.floor(Math.random() * lista.length)];
        return `*${autor}* ${f}`;
    }
    return `*${autor}* hace ${inter}`;
};

export const nombreBonito = (inter: string): string => inter.replace(/_/g, ' ');
