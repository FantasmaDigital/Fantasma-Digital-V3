import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { catalog } from '../../app/container';
import { SectionTitle, ServiceList, Words } from '../components/Content';
import { Journey } from '../components/Journey';
import { useParallax } from '../hooks/motion';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function HomePage() {
  const scope = useRef<HTMLDivElement>(null);
  const company = catalog.company();
  const partners = catalog.partners();
  useParallax(scope);
  useDocumentMeta('Ingeniería de software', company.pitch, '/');

  return (
    <div ref={scope}>
      <Journey />

      <section className="section statement">
        <p className="eyebrow">Manifiesto Ghost Code</p>
        <Words className="statement__text">
          El software más potente es el que nunca ves. Eliminamos lo innecesario hasta que solo quede el alma.
        </Words>
        <Link className="link" to="/philosophy">
          Leer la filosofía →
        </Link>
      </section>

      <section className="section" id="servicios">
        <SectionTitle eyebrow="¿En qué te podemos ayudar?">Lo que construimos</SectionTitle>
        <ServiceList services={catalog.services()} />
      </section>

      <section className="partners" aria-labelledby="aliados">
        <h2 id="aliados" className="eyebrow">
          Alianzas que ya confían en nuestra ingeniería
        </h2>
        <div className="marquee">
          {[false, true].map((copy) => (
            <ul key={String(copy)} aria-hidden={copy || undefined}>
              {partners.map((partner) => (
                <li key={partner.name}>
                  <img src={partner.logo} alt={partner.name} loading="lazy" />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionTitle eyebrow="Por qué elegir Fantasma Digital">Tecnología robusta</SectionTitle>
        <ul className="cards cards--three">
          {catalog.reasons().map((reason) => (
            <li key={reason.title} data-reveal>
              <h3>{reason.title}</h3>
              <p>{reason.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="section">
        <SectionTitle eyebrow="Seguridad digital">La auditoría no es opcional</SectionTitle>
        <ul className="cards cards--four">
          {catalog.security().map((item) => (
            <li key={item.title} data-reveal>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
