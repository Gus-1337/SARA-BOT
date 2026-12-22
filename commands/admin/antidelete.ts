import { claveToggle } from '../../lib/grupos.ts';

export default {
    command: ['antidelete'],
    description: 'Avisa cuando alguien borra un mensaje',
    category: 'admin',
    group: true,
    run: claveToggle('antidelete').run
};
