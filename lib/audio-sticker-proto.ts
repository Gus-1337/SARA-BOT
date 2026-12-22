const CAMPO_ENTORNO = 134;
const CAMPO_MENSAJE = 1;
const CAMPO_STICKER = 26;
const CAMPO_AUDIO_EN_STICKER = 26;
const CAMPO_PREMIUM = 24;

const longitudDelimitada = (numero: number) => (numero << 3) | 2;
const varintSimple = (numero: number) => (numero << 3) | 0;

const MAX_SONIDOS = 300;
const TTL_SONIDO = 30 * 60_000;
const sonidos = new Map<string, { sticker: any; cuando: number }>();

const desenvolverSobre = (mensaje: any): any => {
    let actual = mensaje;
    for (let i = 0; i < 5 && actual; i++) {
        const siguiente = actual.audioStickerMessage?.message;
        if (!siguiente) break;
        actual = siguiente;
    }
    return actual;
};

export const guardarSonido = (id: string, mensaje: any): void => {
    if (!id || !mensaje) return;
    const sticker = desenvolverSobre(mensaje)?.stickerMessage;
    if (!sticker?.audioMessage) return;
    sonidos.delete(id);
    sonidos.set(id, { sticker, cuando: Date.now() });
    while (sonidos.size > MAX_SONIDOS) sonidos.delete(sonidos.keys().next().value as string);
};

export const sonidoDe = (id?: string): any => {
    if (!id) return null;
    const guardado = sonidos.get(id);
    if (!guardado) return null;
    if (Date.now() - guardado.cuando > TTL_SONIDO) {
        sonidos.delete(id);
        return null;
    }
    return guardado.sticker;
};

const leerVarint = (buf: Uint8Array, desde: number): [number, number] => {
    let valor = 0;
    let salto = 0;
    let i = desde;
    while (i < buf.length) {
        const byte = buf[i++];
        valor += (byte & 0x7f) * 2 ** salto;
        if (!(byte & 0x80)) break;
        salto += 7;
    }
    return [valor, i];
};

const sacarCampo = (buf: Uint8Array, numero: number): Uint8Array | null => {
    let pos = 0;
    while (pos < buf.length) {
        const [tag, trasTag] = leerVarint(buf, pos);
        const tipo = tag % 8;
        const campo = Math.floor(tag / 8);
        pos = trasTag;
        if (tipo === 2) {
            const [largo, trasLargo] = leerVarint(buf, pos);
            pos = trasLargo;
            if (campo === numero) return buf.subarray(pos, pos + largo);
            pos += largo;
        } else if (tipo === 0) {
            pos = leerVarint(buf, pos)[1];
        } else if (tipo === 1) {
            pos += 8;
        } else if (tipo === 5) {
            pos += 4;
        } else {
            return null;
        }
    }
    return null;
};

const decodeStickerConAudio = (M: any) => {
    const base = M.StickerMessage.decode;

    return (reader: any, length?: any) => {
        const inicio = reader instanceof Uint8Array ? 0 : (reader?.pos ?? 0);
        const propio = reader instanceof Uint8Array;
        const mensaje: any = base(reader, length);

        try {
            if (mensaje && !mensaje.audioMessage && M.AudioMessage) {
                const bytes = propio ? reader : reader?.buf?.subarray(inicio, reader.pos);
                const audio = bytes?.length ? sacarCampo(bytes, CAMPO_AUDIO_EN_STICKER) : null;
                if (audio?.length) {
                    const audioMessage = M.AudioMessage.decode(audio);
                    if (audioMessage) mensaje.audioMessage = audioMessage;
                }
            }
        } catch {
        }

        return mensaje;
    };
};

const decodeMensajeConSobre = (M: any) => {
    const base = M.decode;

    return (reader: any, length?: any) => {
        const inicio = reader instanceof Uint8Array ? 0 : (reader?.pos ?? 0);
        const propio = reader instanceof Uint8Array;
        const mensaje: any = base(reader, length);

        try {
            if (mensaje && !mensaje.stickerMessage) {
                const bytes = propio ? reader : reader?.buf?.subarray(inicio, reader.pos);
                const sobre = bytes?.length ? sacarCampo(bytes, CAMPO_ENTORNO) : null;
                const internoBytes = sobre?.length ? sacarCampo(sobre, CAMPO_MENSAJE) : null;
                if (internoBytes?.length) {
                    const interno = base.call(M, internoBytes);
                    if (interno?.stickerMessage) {
                        mensaje.stickerMessage = interno.stickerMessage;
                        mensaje.audioStickerMessage = { message: interno };
                    }
                }
            }
        } catch {
        }

        return mensaje;
    };
};

export function modificarProto(p: any) {
    const M = p?.Message;
    if (!M || M.__audioStickerPatchedV6) return;

    if (M.StickerMessage) {
        M.StickerMessage.decode = decodeStickerConAudio(M);
        const codificarStickerAnterior = M.StickerMessage.encode;

        M.StickerMessage.encode = function (mensaje: any, writer: any) {
            const audio = mensaje?.audioMessage;

            if (audio && Object.prototype.hasOwnProperty.call(mensaje, 'audioMessage')) {
                delete mensaje.audioMessage;
            }

            const w = codificarStickerAnterior.call(this, mensaje, writer);

            if (audio && M.AudioMessage) {
                mensaje.audioMessage = audio;

                w.uint32(varintSimple(CAMPO_PREMIUM)).int32(0);
                M.AudioMessage.encode(audio, w.uint32(longitudDelimitada(CAMPO_AUDIO_EN_STICKER)).fork()).ldelim();
            }

            return w;
        };
    }

    M.decode = decodeMensajeConSobre(M);

    const codificarMensajeAnterior = M.encode;

    M.encode = function (mensaje: any, writer: any) {
        const sticker = mensaje?.stickerMessage;
        const conAudio = Boolean(sticker && sticker.audioMessage &&
            Object.prototype.hasOwnProperty.call(sticker, 'audioMessage'));

        if (!conAudio) return codificarMensajeAnterior.call(this, mensaje, writer);

        delete mensaje.stickerMessage;

        let w = writer;
        try {
            w = codificarMensajeAnterior.call(this, mensaje, writer);

            const envoltorio = w.uint32(longitudDelimitada(CAMPO_ENTORNO)).fork();
            const interno = envoltorio.uint32(longitudDelimitada(CAMPO_MENSAJE)).fork();
            codificarMensajeAnterior.call(this, { stickerMessage: sticker }, interno);
            interno.ldelim();
            envoltorio.ldelim();
        } finally {
            mensaje.stickerMessage = sticker;
        }

        return w;
    };

    M.__audioStickerPatchedV6 = true;
}
