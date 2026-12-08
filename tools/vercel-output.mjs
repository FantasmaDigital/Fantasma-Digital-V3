/**
 * Arma .vercel/output (Build Output API): el sitio estático y la función del formulario.
 * Uso: npm run build:vercel
 */
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const output = `${root}.vercel/output`;
const fn = `${output}/functions/api/projects/submit.func`;
const json = (file, data) => writeFile(file, JSON.stringify(data, null, 2));

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(`${root}client/dist`, `${output}/static`, { recursive: true });

// La API va en un solo archivo, con sus dependencias dentro.
await build({
  configFile: false,
  logLevel: 'warn',
  root: `${root}server`,
  ssr: { noExternal: true },
  build: {
    ssr: 'src/vercel.ts',
    outDir: fn,
    target: 'node24',
    rollupOptions: { output: { entryFileNames: 'index.mjs', codeSplitting: false } },
  },
});

await json(`${fn}/.vc-config.json`, {
  runtime: 'nodejs24.x',
  handler: 'index.mjs',
  launcherType: 'Nodejs',
  shouldAddHelpers: false,
  maxDuration: 30,
});

await json(`${output}/config.json`, {
  version: 3,
  routes: [
    {
      src: '/(.*)',
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
      continue: true,
    },
    { src: '/assets/(.*)', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' }, continue: true },
    { src: '/(models|projects|partners)/(.*)', headers: { 'Cache-Control': 'public, max-age=86400' }, continue: true },
    { handle: 'filesystem' },
    // Rutas de la aplicación (React Router).
    { src: '/(?!api/).*', dest: '/index.html' },
  ],
});

console.log('Listo: .vercel/output');
