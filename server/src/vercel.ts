/** Función de Vercel para POST /api/projects/submit. */
import { compose } from './compose.js';

// Vercel pone un proxy delante: sin esto el límite de envíos no distingue visitantes.
export default compose({ NODE_ENV: 'production', TRUST_PROXY: '1', ...process.env }).app;
