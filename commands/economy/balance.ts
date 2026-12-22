import { usuario, money, coin, titulo, total } from '../../lib/economia.ts';

export default {
    command: ['bal', 'balance', 'coins'],
    description: 'Muestra tu balance',
    category: 'economy',
    run: async ({ sender, pushName, reply, msg }: any) => {
        const citado = (Object.values(msg?.message || {}).find((v: any) => v?.contextInfo) as any)?.contextInfo?.participant;
        const objetivo = citado || sender;
        const u = usuario(objetivo);
        if (!u) return reply('⚠️ No pude leer tu cuenta.');
        return reply(
`${titulo('BALANCE')}

  ▸ usuario   ${pushName}
  ▸ cartera   ${money(u.coins)} ${coin()}
  ▸ banco     ${money(u.banco)} ${coin()}
  ▸ total     ${money(total(u))} ${coin()}
  ▸ racha     ${u.streak || 0} día(s)

  ✦ SARA-BOT`
        );
    }
};
