import { getAggregateVotesInPollMessage } from '@whiskeysockets/baileys';

type Entrada = { chat: string; message: any; opciones: Record<string, string>; pushName: string; at: number };

const TTL = 24 * 60 * 60 * 1000;
const MAX = 200;
const mapa = new Map<string, Entrada>();

const limpiar = () => {
    const ahora = Date.now();
    for (const [k, v] of mapa) if (ahora - v.at > TTL) mapa.delete(k);
    while (mapa.size > MAX) mapa.delete(mapa.keys().next().value as string);
};

export const guardarEncuesta = (id: string, chat: string, message: any, opciones: Record<string, string>, pushName: string) => {
    if (!id || !message) return;
    limpiar();
    mapa.set(id, { chat, message, opciones, pushName, at: Date.now() });
};

export const mensajeEncuesta = (key: any): any => mapa.get(String(key?.id || ''))?.message;

export const votoEncuesta = (update: any, meId: string) => {
    const id = String(update?.key?.id || '');
    const entrada = mapa.get(id);
    const votos = update?.update?.pollUpdates;
    if (!entrada || !Array.isArray(votos) || !votos.length) return null;
    const agregado = getAggregateVotesInPollMessage({ message: entrada.message, pollUpdates: votos }, meId);
    const elegida = agregado.find((a: any) => a.voters?.length);
    if (!elegida) return null;
    const comando = entrada.opciones[elegida.name];
    if (!comando) return null;
    return {
        chat: entrada.chat,
        comando,
        voter: String(elegida.voters[0]),
        pushName: entrada.pushName
    };
};
