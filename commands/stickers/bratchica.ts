import brat from './brat.ts';

export default {
    command: ['bratchica', 'bratgirl'],
    description: 'Sticker brat versión chica (rosa)',
    category: 'stickers',
    run: (ctx: any) => brat.run({ ...ctx, args: ['chica', ...(ctx.args || [])] })
};
