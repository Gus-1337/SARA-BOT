# SARA-BOT

Bot de WhatsApp en TypeScript, simple y fácil de usar.

## Instalar

```bash
npm install
```

## Iniciar

```bash
npm start
```

La primera vez muestra un **QR** en la terminal: escanealo desde
WhatsApp → Dispositivos vinculados. La sesión se guarda en `sesion/`.

## Configurar

Todo está en `config.ts`:

```ts
export const config = {
    botName: 'SARA-BOT',
    prefix: '.',
    owner: ['51999000000'],   // tus números, sin + ni espacios
    selfReply: true,
    footer: 'SARA-BOT'
};
```

## Crear un comando

Creá un archivo en `commands/<categoria>/<nombre>.ts`:

```ts
export default {
    command: ['hola', 'hi'],          // nombres y alias
    description: 'Saluda',
    category: 'main',
    run: async ({ reply, pushName }) => {
        await reply(`¡Hola ${pushName}! 👋`);
    }
};
```

El handler lo carga solo (no hay que registrar nada) y lo ejecuta cuando
alguien escribe `.hola`.

### Lo que recibe `run(ctx)`

| campo | qué es |
|---|---|
| `sock` | el socket de Baileys |
| `msg` | el mensaje crudo |
| `chat` | jid del chat (grupo o privado) |
| `sender` | jid de quien escribió |
| `args` | palabras después del comando (`['500', 'rojo']`) |
| `text` | todo el texto después del comando |
| `usedPrefix` | el prefijo usado (`.`) |
| `isGroup` | `true` si es grupo |
| `isOwner` | `true` si lo escribió un dueño |
| `pushName` | nombre de quien escribe |
| `reply(texto)` | responde citando el mensaje |

## Estructura

```
SARA-BOT/
├── index.ts       conexión a WhatsApp (QR, reconexión)
├── handler.ts     lee el comando y lo ejecuta
├── config.ts      configuración
├── commands/      los comandos (se cargan solos)
└── sesion/        credenciales (se crea al iniciar; no se sube a git)
```

## Comandos de ejemplo

- `.ping` — prueba de que responde
- `.menu` — lista todos los comandos cargados
