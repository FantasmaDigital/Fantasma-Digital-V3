/** Entidades del negocio. Esta capa no depende de React, Three.js ni del navegador. */

export interface Metric {
  value: string;
  label: string;
}

export interface Service {
  slug: string;
  title: string;
  summary: string;
  tags: readonly string[];
  headline: string;
  description: string;
  challenge: string;
  solution: string;
  results: readonly Metric[];
  stack: readonly string[];
}

export interface ProjectFeature {
  title: string;
  description: string;
  items: readonly string[];
}

/** Cómo se enseña un proyecto: en el teléfono o en el navegador de un portátil. */
export interface ProjectDisplay {
  device: 'phone' | 'browser';
  /**
   * Zona de la imagen que es la pantalla, como fracciones [x, y] de sus esquinas
   * superior izquierda, superior derecha, inferior derecha e inferior izquierda.
   */
  screen?: readonly (readonly [number, number])[];
}

export interface Project {
  slug: string;
  title: string;
  subtitle: string;
  industry: string;
  tech: string;
  image: string;
  display: ProjectDisplay;
  summary: string;
  story: readonly string[];
  metrics: readonly Metric[];
  features: readonly ProjectFeature[];
  quote: string;
}

/** Un producto propio que se promociona en el recorrido. */
export interface Product {
  name: string;
  tagline: string;
  url: string;
  highlights: readonly string[];
  /** Conversaciones de ejemplo, una por rubro. */
  demos: readonly ProductDemo[];
}

export interface ProductDemo {
  sector: string;
  /** Nombre del contacto en el chat: «Tu salón». */
  business: string;
  /** Lo que queda registrado en el panel al terminar la conversación. */
  outcome: { title: string; detail: string };
  exchanges: readonly {
    /** Lo que escribe el cliente. */
    ask: string;
    reply: string;
    /** Palabras que, escritas a mano, llevan a esta respuesta. */
    keywords: readonly string[];
  }[];
}

export interface Partner {
  name: string;
  logo: string;
}

/** Una de las capas del sistema que se recorre con el scroll en la portada. */
export interface SystemLayer {
  id: string;
  title: string;
  scene: string;
  description: string;
  /** Mensaje que muestra la etiqueta flotante sobre la capa. */
  signal: string;
  serviceSlugs: readonly string[];
  /** Detalles que se pueden tocar en la escena, si se quiere: cada uno enseña qué hace la capa. */
  touchpoints: readonly { label: string; result: string }[];
}

export interface Principle {
  title: string;
  description: string;
}

export interface CompanyProfile {
  name: string;
  tagline: string;
  pitch: string;
  city: string;
  whatsapp: string;
  whatsappMessage: string;
  url: string;
  socials: readonly { label: string; href: string }[];
}
