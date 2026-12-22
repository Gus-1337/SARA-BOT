export default {
    command: ['group', 'grupinfo', 'infogrupo'],
    description: 'Información del grupo',
    category: 'admin',
    group: true,
    run: async ({ sock, msg, chat, participants, reply }: any) => {
        const meta = await sock.groupMetadata(chat).catch(() => null);
        if (!meta) return reply('⚠️ No pude leer la info del grupo.');
        const admins = (meta.participants || []).filter((p: any) => p.admin);
        return reply(
`╭─── ── ──────── ── ───╮
   ✦ GRUPO
╰─── ── ──────── ── ───╯

  ▸ nombre    ${meta.subject || '—'}
  ▸ id        ${chat}
  ▸ miembros  ${(meta.participants || []).length}
  ▸ admins    ${admins.length}
  ▸ creador   ${meta.owner ? '+' + String(meta.owner).split('@')[0] : '—'}
  ▸ desc      ${String(meta.desc || '—').slice(0, 120)}

  ✦ SARA-BOT`
        );
    }
};
