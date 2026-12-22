export default {
    command: ['hora', 'time'],
    description: 'Muestra la hora actual',
    category: 'tools',
    run: async ({ args, reply }: any) => {
        const zona = String((args || [])[0] || 'America/Lima');
        try {
            const fecha = new Date().toLocaleString('es-PE', { timeZone: zona, dateStyle: 'full', timeStyle: 'medium' });
            return reply(`🕐 ${fecha}`);
        } catch {
            return reply('⚠️ Zona horaria inválida. Ej: America/Lima, Europe/Madrid, Asia/Tokyo');
        }
    }
};
