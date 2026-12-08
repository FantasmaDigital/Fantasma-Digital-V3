/** Bloques de contenido reutilizables. */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Service } from '../../domain/models';

export function Words({ children, className }: { children: string; className?: string }) {
  return (
    <p className={className} data-words>
      {children.split(' ').map((word, i) => (
        <span key={i}>{word} </span>
      ))}
    </p>
  );
}

export function SectionTitle({ eyebrow, children }: { eyebrow: string; children: ReactNode }) {
  return (
    <header className="section-title" data-reveal>
      <p className="eyebrow">{eyebrow}</p>
      <h2>{children}</h2>
    </header>
  );
}

export function ServiceList({ services }: { services: readonly Service[] }) {
  return (
    <ol className="services">
      {services.map((service, index) => (
        <li key={service.slug} data-reveal>
          <Link to={`/solutions/${service.slug}`}>
            <span className="services__index">{String(index + 1).padStart(2, '0')}</span>
            <span className="services__title">{service.title}</span>
            <span className="services__summary">{service.summary}</span>
            <span className="services__arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
