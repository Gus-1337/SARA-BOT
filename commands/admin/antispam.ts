import { claveToggle } from '../../lib/grupos.ts';

export default {
    command: ['antispam'],
    description: 'Borra mensajes repetidos (flood)',
    category: 'admin',
    group: true,
    run: claveToggle('antispam').run
};
