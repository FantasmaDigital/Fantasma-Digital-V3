/**
 * Al compilar, genera un HTML por ruta con sus metadatos (para que buscadores y redes
 * no dependan de JavaScript), la página 404, el sitemap y la lista de redirecciones.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import type { Plugin, ResolvedConfig } from 'vite';
import { createCatalog } from '../src/application/catalog';
import { LEGACY_ROUTES, metaTags, notFoundPage, sitePages, type PageSeo } from '../src/application/seo';
import { StaticContentRepository } from '../src/infrastructure/content/StaticContentRepository';

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function seoPages(): Plugin {
  const catalog = createCatalog(new StaticContentRepository());
  const { url } = catalog.company();
  const pages = sitePages(catalog);
  let config: ResolvedConfig;

  // Códigos de verificación de Search Console y Bing Webmaster (se definen al desplegar).
  const verification = [
    process.env.VITE_GSC_VERIFICATION && `<meta name="google-site-verification" content="${escape(process.env.VITE_GSC_VERIFICATION)}" />`,
    process.env.VITE_BING_VERIFICATION && `<meta name="msvalidate.01" content="${escape(process.env.VITE_BING_VERIFICATION)}" />`,
  ];
  const stamp = new Date().toISOString().slice(0, 10);

  const head = (page: PageSeo) =>
    [
      `<title>${escape(page.title)}</title>`,
      ...metaTags(page, catalog).map(({ attr, key, content }) => `<meta ${attr}="${key}" content="${escape(content)}" />`),
      ...verification,
      page.noindex ? '' : `<link rel="canonical" href="${url}${page.path}" />`,
      `<script type="application/ld+json" id="datos-estructurados">${JSON.stringify(page.jsonLd).replace(/</g, '\\u003c')}</script>`,
    ]
      .filter(Boolean)
      .join('\n    ');

  const fallback = (page: PageSeo) =>
    `<noscript><h1>${escape(page.title)}</h1><p>${escape(page.description)}</p><ul>${pages
      .map((other) => `<li><a href="${other.path}">${escape(other.title)}</a></li>`)
      .join('')}</ul></noscript>`;

  return {
    name: 'seo-pages',
    apply: 'build',
    configResolved: (resolved) => void (config = resolved),
    async closeBundle() {
      const out = resolve(config.root, config.build.outDir);
      const template = await readFile(join(out, 'index.html'), 'utf8');
      const block = /<!--seo-->[\s\S]*<!--\/seo-->/;
      if (!block.test(template)) throw new Error('index.html necesita las marcas <!--seo--> y <!--/seo-->');

      const write = async (file: string, content: string) => {
        await mkdir(dirname(join(out, file)), { recursive: true });
        await writeFile(join(out, file), content);
      };
      const render = (page: PageSeo) =>
        template.replace(block, () => head(page)).replace('<div id="root"></div>', () => `<div id="root"></div>\n    ${fallback(page)}`);

      for (const page of pages) await write(`.${page.path === '/' ? '' : page.path}/index.html`, render(page));
      await write('404.html', render(notFoundPage(catalog)));
      await write(
        'sitemap.xml',
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
          .map((page) => `  <url><loc>${url}${page.path}</loc><lastmod>${stamp}</lastmod></url>`)
          .join('\n')}\n</urlset>\n`,
      );
      await write('redirects.json', JSON.stringify(LEGACY_ROUTES));
    },
  };
}
