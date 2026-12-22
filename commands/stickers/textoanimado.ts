import brat from './brat.ts';

export default {
    command: ['textoanimado', 'attp'],
    description: 'Sticker de texto animado con neón',
    category: 'stickers',
    run: (ctx: any) => brat.run({ ...ctx, args: ['attp', ...(ctx.args || [])] })
};
