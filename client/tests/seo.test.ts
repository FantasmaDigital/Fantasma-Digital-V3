import { describe, expect, it } from 'vitest';
import { createCatalog } from '../src/application/catalog';
import { clip, sitePages } from '../src/application/seo';
import { StaticContentRepository } from '../src/infrastructure/content/StaticContentRepository';

describe('SEO', () => {
  const catalog = createCatalog(new StaticContentRepository());
  const pages = sitePages(catalog);

  it('tiene una página por ruta, con título y descripción únicos', () => {
    expect(pages).toHaveLength(4 + catalog.services().length + catalog.projects().length);
    for (const field of ['path', 'title', 'description'] as const) {
      expect(new Set(pages.map((page) => page[field])).size).toBe(pages.length);
    }
  });

  it('mantiene las descripciones dentro de lo que muestra un buscador', () => {
    for (const page of pages) expect(page.description.length).toBeLessThanOrEqual(158);
    expect(clip('uno dos tres', 9)).toBe('uno dos…');
  });
});
