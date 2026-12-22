import { webpDeBuffer } from '../../lib/sticker.ts';
import { config } from '../../config.ts';

const STELLAR = 'https://api.stellarwa.xyz';
const STELLAR_KEY = 'proyectsV2';

const bajar = async (url: string): Promise<Buffer> => {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) throw new Error(`http ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
};

const json = async (url: string): Promise<any> => {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`http ${res.status}`);
    return res.json();
};

export default {
    command: ['stickerpack', 'spack'],
    description: 'Descarga un pack de stickers de Sticker.ly',
    category: 'stickers',
    run: async ({ sock, msg, chat, args, reply }: any) => {
        const texto = String((args || []).join(' ') || '').trim();
        if (!texto) return reply('《✧》 Ingresa un texto o link de sticker.ly');

        const reaccionar = (emoji: string) => sock.sendMessage(chat, { react: { text: emoji, key: msg.key } }).catch(() => null);
        await reaccionar('⏳');

        try {
            let packData: any;
            if (/sticker\.ly\/s\//i.test(texto)) {
                const data = await json(`${STELLAR}/stickerly/detail?url=${encodeURIComponent(texto)}&key=${STELLAR_KEY}`);
                if (!data?.status) throw new Error('pack privado o no disponible');
                packData = data.detalles;
            } else {
                const data = await json(`${STELLAR}/stickerly/search?query=${encodeURIComponent(texto)}&key=${STELLAR_KEY}`);
                if (!data?.status || !data.resultados?.length) {
                    await reaccionar('❌');
                    return reply(`⚠️ No hay packs para *${texto}*.`);
                }
                const lista = data.resultados;
                const elegido = lista[Math.floor(Math.random() * Math.min(5, lista.length))];
                const detalle = await json(`${STELLAR}/stickerly/detail?url=${encodeURIComponent(elegido.url)}&key=${STELLAR_KEY}`);
                packData = detalle?.detalles;
            }

            const stickers = (packData?.stickers || []).slice(0, 30);
            if (!stickers.length) throw new Error('pack sin stickers');

            const convertidos = (await Promise.all(stickers.map(async (s: any) => {
                try {
                    const buf = await bajar(s.imageUrl);
                    const sticker = await webpDeBuffer(buf, Boolean(s.isAnimated), String(packData.name || config.botName).slice(0, 30), String(packData.author?.name || config.devName).slice(0, 30));
                    return { sticker, isAnimated: Boolean(s.isAnimated), isLottie: false, emojis: ['🎭'] };
                } catch {
                    return null;
                }
            }))).filter(Boolean);

            if (!convertidos.length) throw new Error('no se pudo convertir ningún sticker');

            const portada = packData.thumbnailUrl ? await bajar(packData.thumbnailUrl).catch(() => null) : null;
            const cover = portada
                ? await webpDeBuffer(portada, false, String(packData.name || config.botName).slice(0, 30), String(packData.author?.name || config.devName).slice(0, 30)).catch(() => null)
                : null;

            await reaccionar('✅');
            return sock.sendMessage(chat, {
                stickerPack: {
                    name: String(packData.name || config.botName).slice(0, 60),
                    publisher: String(packData.author?.name || config.devName),
                    description: `${config.botName}`,
                    cover: cover || convertidos[0].sticker,
                    stickers: convertidos
                }
            }, { quoted: msg });
        } catch (e: any) {
            await reaccionar('❌');
            return reply(`❌ Error: ${String(e?.message || e).slice(0, 100)}`);
        }
    }
};
