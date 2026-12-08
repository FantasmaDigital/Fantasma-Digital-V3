/** Casos de uso de lectura sobre el contenido del sitio. */
import type { Project, Service, SystemLayer } from '../domain/models';
import type { ContentRepository } from '../domain/ports';

export function createCatalog(content: ContentRepository) {
  const findService = (slug: string): Service | undefined =>
    content.services().find((service) => service.slug === slug);

  return {
    company: () => content.company(),
    services: () => content.services(),
    projects: () => content.projects(),
    product: () => content.product(),
    partners: () => content.partners(),
    layers: () => content.layers(),
    principles: () => content.principles(),
    reasons: () => content.reasons(),
    security: () => content.security(),
    findService,
    findProject: (slug: string): Project | undefined =>
      content.projects().find((project) => project.slug === slug),
    servicesOfLayer: (layer: SystemLayer): Service[] =>
      layer.serviceSlugs.map(findService).filter((service): service is Service => Boolean(service)),
    whatsappUrl: () => {
      const { whatsapp, whatsappMessage } = content.company();
      return `https://wa.me/${whatsapp}?text=${encodeURIComponent(whatsappMessage)}`;
    },
  };
}

export type Catalog = ReturnType<typeof createCatalog>;
