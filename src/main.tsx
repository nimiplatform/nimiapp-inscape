import { mountInscape } from './shell/mount-inscape.js';

const dispose = mountInscape();
if (import.meta.hot) import.meta.hot.dispose(dispose);
