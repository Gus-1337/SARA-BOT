/**
 * SARA-BOT — Configuración
 * Editá estos valores y listo. Todo lo importante está acá arriba.
 */

export const config = {
    // Nombre del bot (aparece en el menú y en los mensajes)
    botName: 'SARA-BOT',

    // Prefijo de los comandos
    prefix: '.',

    // Números de los dueños (solo números, sin + ni espacios). Ej: ['51999000000']
    owner: ['51999000000'],

    // ¿El bot responde a su propia cuenta desde el mismo celular?
    selfReply: true,

    // Emoji/estilo del menú
    footer: 'SARA-BOT'
};

export type Config = typeof config;
export default config;
