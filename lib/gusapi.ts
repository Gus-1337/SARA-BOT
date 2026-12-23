export const GUS_API = 'https://gus-api-sioo.onrender.com';

const esMp3 = (b: Buffer) => b.subarray(0, 3).toString('ascii') === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0);

export const audioGusApi = async (consulta: string): Promise<Buffer | null> => {
    try {
        const res = await fetch(`${GUS_API}/v1/play?q=${encodeURIComponent(consulta)}`, {
            signal: AbortSignal.timeout(120000)
        });
        if (!res.ok) return null;
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length < 20000 || buf.length > 48 * 1024 * 1024) return null;
        if (!esMp3(buf)) return null;
        return buf;
    } catch {
        return null;
    }
};
