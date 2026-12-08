import { useEffect } from 'react';
import { catalog } from '../../app/container';

function upsert(selector: string, create: () => HTMLElement): HTMLElement {
  const existing = document.head.querySelector<HTMLElement>(selector);
  if (existing) return existing;
  const element = create();
  document.head.append(element);
  return element;
}

/** Título, descripción y URL canónica por página. */
export function useDocumentMeta(title: string, description: string, path: string): void {
  useEffect(() => {
    const { name, url } = catalog.company();
    document.title = `${title} | ${name}`;

    upsert('meta[name="description"]', () => {
      const meta = document.createElement('meta');
      meta.name = 'description';
      return meta;
    }).setAttribute('content', description);

    upsert('link[rel="canonical"]', () => {
      const link = document.createElement('link');
      link.rel = 'canonical';
      return link;
    }).setAttribute('href', `${url}${path}`);
  }, [title, description, path]);
}
