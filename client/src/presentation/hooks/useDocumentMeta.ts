import { useEffect } from 'react';
import { catalog } from '../../app/container';
import { metaTags, notFoundPage, sitePages } from '../../application/seo';

function upsert(selector: string, create: () => HTMLElement): HTMLElement {
  const existing = document.head.querySelector<HTMLElement>(selector);
  if (existing) return existing;
  const element = create();
  document.head.append(element);
  return element;
}

/** Actualiza título, metadatos, URL canónica y datos estructurados al cambiar de página. */
export function useDocumentMeta(path: string): void {
  useEffect(() => {
    const page = sitePages(catalog).find((candidate) => candidate.path === path) ?? notFoundPage(catalog);
    document.title = page.title;

    for (const { attr, key, content } of metaTags(page, catalog)) {
      upsert(`meta[${attr}="${key}"]`, () => {
        const meta = document.createElement('meta');
        meta.setAttribute(attr, key);
        return meta;
      }).setAttribute('content', content);
    }

    if (page.noindex) document.head.querySelector('link[rel="canonical"]')?.remove();
    else {
      upsert('link[rel="canonical"]', () => {
        const link = document.createElement('link');
        link.rel = 'canonical';
        return link;
      }).setAttribute('href', `${catalog.company().url}${page.path}`);
    }

    upsert('script#datos-estructurados', () => {
      const script = document.createElement('script');
      script.id = 'datos-estructurados';
      script.type = 'application/ld+json';
      return script;
    }).textContent = JSON.stringify(page.jsonLd);
  }, [path]);
}
