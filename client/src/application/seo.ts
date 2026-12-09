/**
 * Datos para buscadores y redes, en un solo sitio: los usan las páginas al navegar
 * y la compilación para generar el HTML de cada ruta y el sitemap.
 */
import type { Catalog } from './catalog';

export interface PageSeo {
  path: string;
  title: string;
  description: string;
  /** No debe aparecer en buscadores. */
  noindex?: boolean;
  /** Datos estructurados de schema.org. */
  jsonLd: object[];
}

/** Rutas de la V2 que ya no existen como página propia, y su destino. */
export const LEGACY_ROUTES: Readonly<Record<string, string>> = {
  '/landing': '/',
  '/ecosystem': '/solutions',
  '/stack': '/solutions',
  '/deployed': '/',
  '/eng/dossier': '/',
  '/eng/hud': '/',
};

export const SOCIAL_IMAGE = { path: '/brand/social.jpg', width: 1200, height: 630 };

/** Los buscadores cortan las descripciones largas: se recorta en una palabra completa. */
export function clip(text: string, max = 158): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,.;:—-]+$/, '')}…`;
}

export function sitePages(catalog: Catalog): PageSeo[] {
  const company = catalog.company();
  const { url, name } = company;
  const organization = `${url}/#empresa`;
  const branded = (title: string) => `${title} | ${name}`;

  const breadcrumbs = (...trail: [string, string][]) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [['Inicio', '/'] as [string, string], ...trail].map(([label, path], index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: label,
      item: `${url}${path}`,
    })),
  });

  const page = (path: string, title: string, description: string, jsonLd: object[] = [], withBrand = true): PageSeo => ({
    path,
    title: withBrand ? branded(title) : title,
    description: clip(description),
    jsonLd,
  });

  const home = page(
    '/',
    'Desarrollo de software en El Salvador',
    'Desarrollo web, apps móviles, inteligencia artificial y ciberseguridad a la medida. Empresa de software en San Salvador. Cotiza tu proyecto sin costo.',
    [
      {
        '@context': 'https://schema.org',
        '@type': 'ProfessionalService',
        '@id': organization,
        name,
        url: `${url}/`,
        description: company.pitch,
        slogan: company.tagline,
        logo: `${url}/brand/logo.png`,
        image: `${url}${SOCIAL_IMAGE.path}`,
        telephone: `+${company.whatsapp}`,
        address: { '@type': 'PostalAddress', addressLocality: 'San Salvador', addressCountry: 'SV' },
        areaServed: { '@type': 'Country', name: 'El Salvador' },
        openingHours: 'Mo-Fr 09:00-18:00',
        knowsAbout: catalog.services().map((service) => service.title),
        sameAs: company.socials.map((social) => social.href),
      },
      { '@context': 'https://schema.org', '@type': 'WebSite', name, url: `${url}/`, inLanguage: 'es' },
      {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: catalog.product().name,
        description: catalog.product().tagline,
        url: catalog.product().url,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        publisher: { '@id': organization, '@type': 'ProfessionalService', name },
      },
    ],
  );

  const services = catalog.services().map((service) => {
    const path = `/solutions/${service.slug}`;
    const local = `${service.title} en El Salvador`;
    // "en El Salvador" es la palabra clave local: si con la marca no cabe, se omite la marca.
    return page(path, local, service.summary, [
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: service.title,
        description: service.description,
        url: `${url}${path}`,
        provider: { '@id': organization, '@type': 'ProfessionalService', name },
        areaServed: { '@type': 'Country', name: 'El Salvador' },
      },
      breadcrumbs(['Soluciones', '/solutions'], [service.title, path]),
    ], branded(local).length <= 65);
  });

  const projects = catalog.projects().map((project) => {
    const path = `/dossier/${project.slug}`;
    return page(path, `${project.title}: caso de estudio`, `${project.subtitle}. ${project.summary}`, [
      {
        '@context': 'https://schema.org',
        '@type': 'CreativeWork',
        name: project.title,
        headline: project.subtitle,
        description: project.summary,
        url: `${url}${path}`,
        image: `${url}${project.image}`,
        creator: { '@id': organization, '@type': 'ProfessionalService', name },
      },
      breadcrumbs([project.title, path]),
    ]);
  });

  return [
    home,
    page(
      '/solutions',
      'Servicios de software, IA y ciberseguridad',
      'Desarrollo web, apps móviles, tiendas online, inteligencia artificial, datos, nube y ciberseguridad hechos a la medida en El Salvador.',
      [breadcrumbs(['Soluciones', '/solutions'])],
    ),
    ...services,
    ...projects,
    page(
      '/philosophy',
      'Filosofía Ghost Code',
      'Construimos software que potencia tu negocio de forma invisible y sin fricciones: arquitectura robusta, código limpio y velocidad.',
      [breadcrumbs(['Filosofía', '/philosophy'])],
    ),
    page(
      '/intake',
      'Cotiza tu proyecto de software',
      'Cuéntanos tu proyecto: consulta inicial sin costo. Respondemos en menos de 24 horas hábiles desde San Salvador.',
      [breadcrumbs(['Contacto', '/intake'])],
    ),
  ];
}

export const notFoundPage = (catalog: Catalog): PageSeo => ({
  path: '/404',
  title: `Página no encontrada | ${catalog.company().name}`,
  description: 'La página que buscas no existe.',
  noindex: true,
  jsonLd: [],
});

/** Etiquetas `<meta>` de una página. */
export function metaTags(page: PageSeo, catalog: Catalog): { attr: 'name' | 'property'; key: string; content: string }[] {
  const { url, name } = catalog.company();
  const name_ = (key: string, content: string) => ({ attr: 'name' as const, key, content });
  const property = (key: string, content: string) => ({ attr: 'property' as const, key, content });
  const image = `${url}${SOCIAL_IMAGE.path}`;
  return [
    name_('description', page.description),
    name_('robots', page.noindex ? 'noindex' : 'index, follow, max-image-preview:large'),
    property('og:type', 'website'),
    property('og:locale', 'es_SV'),
    property('og:site_name', name),
    property('og:title', page.title),
    property('og:description', page.description),
    property('og:url', `${url}${page.path}`),
    property('og:image', image),
    property('og:image:width', String(SOCIAL_IMAGE.width)),
    property('og:image:height', String(SOCIAL_IMAGE.height)),
    property('og:image:alt', `${name}: desarrollo de software en San Salvador`),
    name_('twitter:card', 'summary_large_image'),
    name_('twitter:title', page.title),
    name_('twitter:description', page.description),
    name_('twitter:image', image),
  ];
}
