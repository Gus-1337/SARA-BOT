import { claveToggle } from '../../lib/grupos.ts';

export default {
    command: ['bot'],
    description: 'Prende o apaga el bot en el grupo',
    category: 'admin',
    group: true,
    run: claveToggle('bot').run
};
