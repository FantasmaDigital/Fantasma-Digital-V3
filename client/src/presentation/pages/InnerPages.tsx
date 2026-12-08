import { useRef, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { catalog } from '../../app/container';
import { CaseStudy } from '../components/CaseStudy';
import { ContactForm } from '../components/ContactForm';
import { ServiceList, Words } from '../components/Content';
import { useParallax } from '../hooks/motion';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

interface PageProps {
  path: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  title: string;
  lead: string;
  children?: ReactNode;
}

function Page({ path, metaTitle, metaDescription, eyebrow, title, lead, children }: PageProps) {
  const scope = useRef<HTMLDivElement>(null);
  useParallax(scope, path);
  useDocumentMeta(metaTitle, metaDescription, path);

  return (
    <div ref={scope} className="page" key={path}>
      <header className="page__hero">
        <p className="giant giant--back" data-drift="-30" aria-hidden="true">
          {title}
        </p>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="page__lead">{lead}</p>
      </header>
      {children}
    </div>
  );
}

export function SolutionsPage() {
  return (
    <Page
      path="/solutions"
      metaTitle="Soluciones"
      metaDescription="Desarrollo web, inteligencia artificial, datos, nube y ciberseguridad hechos a la medida."
      eyebrow="Lo que construimos"
      title="Cada solución, hecha para ti"
      lead="No vendemos paquetes genéricos. Analizamos tu negocio y construimos exactamente lo que necesitas para crecer, diferenciarte y no depender de nadie más."
    >
      <section className="section">
        <ServiceList services={catalog.services()} />
      </section>
    </Page>
  );
}

export function ServicePage() {
  const service = catalog.findService(useParams().slug ?? '');
  if (!service) return <NotFoundPage />;

  return (
    <Page
      path={`/solutions/${service.slug}`}
      metaTitle={service.title}
      metaDescription={service.description}
      eyebrow={service.headline}
      title={service.title}
      lead={service.description}
    >
      <section className="section split">
        <article data-reveal>
          <h2>El reto</h2>
          <p>{service.challenge}</p>
        </article>
        <article data-reveal>
          <h2>La solución</h2>
          <p>{service.solution}</p>
        </article>
      </section>
      <section className="section">
        <ul className="metrics">
          {service.results.map((result) => (
            <li key={result.label} data-reveal>
              <strong>{result.value}</strong>
              <span>{result.label}</span>
            </li>
          ))}
        </ul>
        <ul className="tags">
          {service.stack.map((technology) => (
            <li key={technology}>{technology}</li>
          ))}
        </ul>
        <div className="page__actions">
          <Link className="button button--solid" to="/intake">
            Cotizar este servicio
          </Link>
          <Link className="button" to="/solutions">
            Ver todas las soluciones
          </Link>
        </div>
      </section>
    </Page>
  );
}

export function ProjectPage() {
  const project = catalog.findProject(useParams().slug ?? '');
  if (!project) return <NotFoundPage />;
  // La key crea un mundo nuevo al pasar de un caso a otro.
  return <CaseStudy key={project.slug} project={project} />;
}

export function PhilosophyPage() {
  return (
    <Page
      path="/philosophy"
      metaTitle="Filosofía Ghost Code"
      metaDescription="Construimos software que potencia tu negocio de forma invisible y sin fricciones."
      eyebrow="Filosofía ingeniero-artista"
      title="Arquitectura robusta. Poder invisible."
      lead="El software debe ser una herramienta invisible que potencie tu negocio, no un obstáculo técnico. Construimos sistemas donde la limpieza del código se traduce en velocidad para tus usuarios."
    >
      {catalog.principles().map((principle, index) => (
        <section key={principle.title} className="section statement">
          <p className="eyebrow">
            0{index + 1} · {principle.title}
          </p>
          <Words className="statement__text">{principle.description}</Words>
        </section>
      ))}
    </Page>
  );
}

export function IntakePage() {
  return (
    <Page
      path="/intake"
      metaTitle="Iniciar proyecto"
      metaDescription="Cuéntanos tu proyecto. Respondemos en menos de 24 horas hábiles."
      eyebrow="Consulta inicial sin costo"
      title="Comencemos algo grande"
      lead="Cuéntanos qué tienes en mente. Respondemos en menos de 24 horas hábiles."
    >
      <section className="section section--narrow">
        <ContactForm />
      </section>
    </Page>
  );
}

export function NotFoundPage() {
  return (
    <Page
      path="/404"
      metaTitle="Página no encontrada"
      metaDescription="La página que buscas no existe."
      eyebrow="Error 404"
      title="Aquí no hay nadie"
      lead="Ni siquiera un fantasma. La página que buscas no existe o cambió de lugar."
    >
      <section className="section">
        <Link className="button button--solid" to="/">
          Volver al inicio
        </Link>
      </section>
    </Page>
  );
}
