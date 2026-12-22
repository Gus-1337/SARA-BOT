const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const cabecera = (titulo: string) =>
`╭─── ── ──────── ── ───╮
   ✦ ${titulo}
╰─── ── ──────── ── ───╯`;

export default {
    command: ['clima', 'tiempo', 'weather'],
    description: 'Muestra el clima de una ciudad',
    category: 'tools',
    run: async ({ args, reply, usedPrefix }: any) => {
        const ciudad = String((args || []).join(' ') || '').trim();
        if (!ciudad) return reply(`《✧》 Usa: ${usedPrefix}clima <ciudad>`);

        try {
            const res = await fetch(`https://wttr.in/${encodeURIComponent(ciudad)}?format=j1&lang=es`, {
                headers: { 'User-Agent': UA },
                signal: AbortSignal.timeout(20000)
            });
            if (!res.ok) throw new Error('la api respondió ' + res.status);
            const d: any = await res.json();
            const actual = d?.current_condition?.[0];
            if (!actual) throw new Error('ciudad no encontrada');

            const lugar = d?.nearest_area?.[0];
            const nombre = lugar?.areaName?.[0]?.value || ciudad;
            const pais = lugar?.country?.[0]?.value || '';
            const desc = actual?.lang_es?.[0]?.value || actual?.weatherDesc?.[0]?.value || '—';
            const hoy = d?.weather?.[0];

            return reply(
`${cabecera('CLIMA')}

  ▸ lugar       ${nombre}${pais ? ', ' + pais : ''}
  ▸ estado      ${desc}
  ▸ temp        ${actual.temp_C}°C (sensación ${actual.FeelsLikeC}°C)
  ▸ humedad     ${actual.humidity}%
  ▸ viento      ${actual.windspeedKmph} km/h
  ▸ máx/mín     ${hoy?.maxtempC ?? '—'}°C / ${hoy?.mintempC ?? '—'}°C

  ✦ SARA-BOT`
            );
        } catch (e: any) {
            return reply(`《✧》 No pude ver el clima de *${ciudad}*.\n> ${String(e?.message || e).slice(0, 100)}`);
        }
    }
};
