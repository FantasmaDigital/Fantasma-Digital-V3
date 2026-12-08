/**
 * Arma .vercel/output (Build Output API): el sitio estático y la función del formulario.
 * Uso: npm run build:vercel
 */
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const output = `${root}.vercel/output`;
const fn = `${output}/functions/api/projects/submit.func`;
const json = (file, data) => writeFile(file, JSON.stringify(data, null, 2));

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(`${root}client/dist`, `${output}/static`, { recursive: true });

// Cada ruta tiene su HTML: se publica sin ".../index.html" (por ejemplo /solutions).
const files = await readdir(`${output}/static`, { recursive: true });
const overrides = Object.fromEntries(
  files
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => file.endsWith('/index.html'))
    .map((file) => [file, { path: file.slice(0, -'/index.html'.length) }]),
);
const redirects = Object.entries(JSON.parse(await readFile(`${output}/static/redirects.json`, 'utf8')));
await rm(`${output}/static/redirects.json`);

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
  overrides,
  routes: [
    ...redirects.map(([from, to]) => ({ src: `^${from}/?$`, headers: { Location: to }, status: 308 })),
    { src: '^/(.+)/$', headers: { Location: '/$1' }, status: 308 },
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
    // Lo que no existe responde 404 de verdad, con la página de "aquí no hay nadie".
    { src: '/(?!api/).*', dest: '/404.html', status: 404 },
  ],
});

console.log('Listo: .vercel/output');
