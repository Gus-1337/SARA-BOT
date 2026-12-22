import { claveToggle } from '../../lib/grupos.ts';

export default {
    command: ['antitoxic'],
    description: 'Borra insultos y malas palabras',
    category: 'admin',
    group: true,
    run: claveToggle('antitoxic').run
};
