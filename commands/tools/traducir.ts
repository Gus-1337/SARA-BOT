const IDIOMAS: Record<string, string> = { es: 'es', en: 'en', pt: 'pt', fr: 'fr', it: 'it', de: 'de', ja: 'ja', ko: 'ko', ru: 'ru', zh: 'zh', ar: 'ar' };

export default {
    command: ['traducir', 'tr', 'translate'],
    description: 'Traduce texto. Ej: .tr en hola amigo',
    category: 'tools',
    run: async ({ args, reply, usedPrefix }: any) => {
        const partes = (args || []).map(String);
        if (partes.length < 2) return reply(`《✧》 Usa: ${usedPrefix}tr <idioma> <texto>\n> Idiomas: en, es, pt, fr, it, de, ja, ko, ru, zh, ar`);
        const idioma = partes.shift()!.toLowerCase();
        if (!IDIOMAS[idioma]) return reply(`⚠️ Idioma no soportado: ${idioma}`);
        const texto = partes.join(' ').slice(0, 450);
        try {
            const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(texto)}&langpair=es|${idioma}`, { signal: AbortSignal.timeout(20000) });
            const d: any = await res.json();
            const salida = d?.responseData?.translatedText;
            if (!salida) throw new Error('sin respuesta');
            return reply(`✦ *${texto}*\n➜ ${salida}`);
        } catch (e: any) {
            return reply(`❌ No pude traducir. ${String(e?.message || e).slice(0, 80)}`);
        }
    }
};
