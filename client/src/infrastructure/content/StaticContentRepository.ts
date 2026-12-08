/** Contenido del sitio. Para editar textos: este archivo, services.json y projects.json. */
import type { CompanyProfile, Partner, Principle, Project, SystemLayer } from '../../domain/models';
import type { ContentRepository } from '../../domain/ports';
import projects from './projects.json';
import services from './services.json';

const company: CompanyProfile = {
  name: 'Fantasma Digital',
  tagline: 'Tu negocio merece tecnología de primer nivel. Construido para no fallar.',
  pitch:
    'Transformamos ideas complejas en activos digitales de alto rendimiento: ingeniería de software, ciberseguridad y arquitecturas escalables.',
  city: 'San Salvador, El Salvador',
  whatsapp: '50377079798',
  whatsappMessage: 'Hola, busco asesoría técnica de Fantasma Digital. He visto el sitio web.',
  url: 'https://fantasmadigital.dev',
  socials: [
    { label: 'GitHub', href: 'https://github.com/FantasmaDigital' },
    { label: 'Instagram', href: 'https://www.instagram.com/fantasmadigitalsv/' },
    { label: 'Facebook', href: 'https://www.facebook.com/p/Fantasma-Digital-61550038745296/' },
    { label: 'TikTok', href: 'https://www.tiktok.com/@fantasmadigitalsv' },
  ],
};

const layers: SystemLayer[] = [
  {
    id: 'interfaz',
    signal: '«quiero comprar esto»',
    title: 'La interfaz',
    scene: 'Un cliente abre tu tienda desde el teléfono, un domingo por la noche.',
    description:
      'Lo que tus clientes ven y tocan: rápido, claro y con tu marca. Si notan la arquitectura, la arquitectura falló.',
    serviceSlugs: ['full-stack-development', 'ecommerce-solutions', 'mobile-development', 'visual-identity-systems'],
  },
  {
    id: 'inteligencia',
    signal: 'entiende, responde y agenda',
    title: 'La inteligencia',
    scene: 'Un agente entiende lo que pide, responde y agenda sin que muevas un dedo.',
    description:
      'Agentes de IA y automatización de marketing que trabajan las 24 horas, basándose en datos reales de tu negocio.',
    serviceSlugs: ['ai-automation', 'algorithmic-marketing-growth', 'api-ecosystems'],
  },
  {
    id: 'datos',
    signal: 'pago e inventario sincronizados',
    title: 'Los datos',
    scene: 'El pago, el inventario y el CRM se actualizan en el mismo instante.',
    description:
      'Una sola fuente de verdad: bases de datos ordenadas, integraciones sin tareas manuales y sistemas antiguos puestos al día.',
    serviceSlugs: ['database-architecture', 'api-ecosystems', 'elite-refactoring'],
  },
  {
    id: 'infraestructura',
    signal: 'en línea y protegido',
    title: 'La infraestructura',
    scene: 'Todo sigue en línea, vigilado y bajo tu control.',
    description: 'Nube o servidores propios, con auditoría de seguridad antes de que alguien más encuentre la puerta.',
    serviceSlugs: ['cloud-devops', 'on-premise-infrastructure', 'technical-audit'],
  },
];

const principles: Principle[] = [
  {
    title: 'El vacío',
    description:
      'Creemos en eliminar lo innecesario hasta que solo quede el alma. El código no es solo lógica; es un fantasma que habita la máquina.',
  },
  {
    title: 'Sin fricción',
    description:
      'La experiencia del usuario es la manifestación física de la disciplina del backend. Si un usuario nota la arquitectura, la arquitectura ha fallado.',
  },
  {
    title: 'Permanencia',
    description:
      'Construye para la posteridad, no para las tendencias. Las estructuras digitales deben poseer la misma integridad que las catedrales de piedra.',
  },
];

const reasons: Principle[] = [
  {
    title: "Crece sin límites",
    description:
      "Tu plataforma evoluciona con tu negocio. Desde 10 usuarios hasta 10 millones, sin cambiar de proveedor ni perder el sueño.",
  },
  {
    title: "Diseño que enamora",
    description: "Interfaces que tus clientes entenderán de inmediato, y que harán que no quieran usar nada más.",
  },
  {
    title: "Tus datos, tu control",
    description:
      "Infraestructura en la nube que solo tú controlas. Nada de dependencias frágiles ni proveedores que te pueden dejar colgado.",
  },
];

const security: Principle[] = [
  {
    title: "Encontramos tus vulnerabilidades",
    description: "Buscamos las puertas traseras antes de que alguien más las encuentre. Análisis profundo, sin rodeos.",
  },
  {
    title: "Cumples con la ley",
    description:
      "GDPR, ISO 27001, SOC 2. Tu empresa en regla, con la documentación que los clientes grandes te van a pedir.",
  },
  {
    title: "Resistente a ataques",
    description: "Simulamos ataques reales para reforzar tus defensas antes de que llegue alguien con malas intenciones.",
  },
  {
    title: "Vigilancia constante",
    description:
      "Si algo raro pasa, lo sabemos antes que tú. Alertas en tiempo real y respuesta inmediata ante cualquier incidente.",
  },
];

const partners: Partner[] = [
  { name: 'Music Center Pro', logo: '/partners/musiccenterpro.png' },
  { name: 'Volamos Viajes', logo: '/partners/volamos-viajes.png' },
  { name: 'Inkspire Studio', logo: '/partners/inkspire-studio.png' },
  { name: 'Abono Viajes', logo: '/partners/abono-viajes.png' },
  { name: 'Grupo Jenomada', logo: '/partners/grupo-jenomada.png' },
  { name: 'Electric Home', logo: '/partners/electric-home.png' },
  { name: 'Todovisa', logo: '/partners/todovisa.png' },
];

export class StaticContentRepository implements ContentRepository {
  company = () => company;
  services = () => services;
  // TypeScript lee el JSON como texto y listas sueltas; aquí se fija el formato del dominio.
  projects = () => projects as unknown as readonly Project[];
  partners = () => partners;
  layers = () => layers;
  principles = () => principles;
  reasons = () => reasons;
  security = () => security;
}
