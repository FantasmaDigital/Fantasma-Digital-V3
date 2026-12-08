/** La portada inmersiva: mundo 3D fijo y secciones que mueven la cámara al hacer scroll. */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { catalog } from '../../app/container';
import { CORE_EXIT } from '../../application/scene';
import { useImmersiveScene } from '../hooks/useImmersiveScene';
import { sceneProjects } from './sceneContent';
import { ProductPhone } from './ProductPhone';
import { Loader, Rail } from './SceneChrome';

/** 1 en `centre`, 0 a partir de `width` de distancia. */
const pulse = (value: number, centre: number, width: number) =>
  String(Math.max(1 - Math.abs(value - centre) / width, 0));

export function Journey() {
  const company = catalog.company();
  const layers = catalog.layers();
  const projects = catalog.projects();
  const product = catalog.product();
  const navigate = useNavigate();
  const [demo, setDemo] = useState(0);

  const { root, canvas, status, active, goTo } = useImmersiveScene({
    options: () => ({
      layerLabels: catalog.layers().map((layer) => layer.title),
      projects: sceneProjects(),
      product: true,
    }),
    onReady: (scene, container) => {
      const tags = [...container.querySelectorAll<HTMLElement>('.tag')];
      scene.onAnchors((anchors) =>
        anchors.forEach(({ x, y, focus }, i) => {
          const tag = tags[i]!;
          tag.style.opacity = String(focus);
          // La etiqueta mide hasta ~300 px: que no se salga por la derecha.
          tag.style.transform = `translate3d(${Math.min(x, window.innerWidth - 320)}px, ${y}px, 0)`;
          tag.classList.toggle('is-active', focus > 0.6);
        }),
      );
    },
    onStage: (stage, container) => {
      const fromCore = stage - catalog.layers().length;
      container.style.setProperty('--hero', String(Math.max(1 - stage * 2.2, 0)));
      // Destello al cruzar el portal, rótulo dentro del núcleo y luz al salir.
      container.style.setProperty('--flash', pulse(fromCore, 0.43, 0.16));
      container.style.setProperty('--inside', pulse(fromCore, 0.8, 0.35));
      container.style.setProperty('--exit', pulse(fromCore, 1 + CORE_EXIT, 0.22));
    },
    onTap: (scene) => {
      const picked = scene.projectAt();
      if (picked !== null) navigate(`/dossier/${catalog.projects()[picked]!.slug}`);
      return picked !== null;
    },
  });

  return (
    <div className="journey" ref={root} data-status={status}>
      <div className="journey__stage" aria-hidden="true">
        <canvas ref={canvas} />
        <div className="journey__shade" />
        <div className="journey__flash" />
        <div className="journey__exit" />
        <div className="journey__inside">
          <p className="eyebrow">Dentro del núcleo</p>
          <p>Lo que no ves es lo que sostiene todo</p>
        </div>
        {layers.map((layer, index) => (
          <div key={layer.id} className={`tag layer--${index + 1}`}>
            <span className="tag__title">{layer.title}</span>
            <span className="tag__signal">{layer.signal}</span>
          </div>
        ))}
        <Loader status={status} />
      </div>

      <div className="journey__content">
        <section className="hero" data-stage>
          <div className="hero__copy">
            <h1 className="hero__heading">
              <span className="eyebrow">Desarrollo de software en El Salvador</span>
              <span className="hero__tagline">{company.tagline}</span>
            </h1>
            <p>{company.pitch}</p>
            <div className="hero__actions">
              <Link className="button button--solid" to="/intake">
                Iniciar proyecto
              </Link>
              <button className="button" type="button" onClick={() => goTo(1)}>
                Recorrer el sistema
              </button>
            </div>
          </div>
          <p className="hero__hint">
            Desliza para descender
            <br />
            Arrastra: orbitar
            <br />
            Toca el agua: enviar una señal
          </p>
        </section>

        {layers.map((layer, index) => (
          <section
            key={layer.id}
            className={`layer layer--${index + 1}${active === index + 1 ? ' is-current' : ''}`}
            data-stage
            aria-labelledby={layer.id}
          >
            <div className="layer__panel">
              <p className="eyebrow">
                Capa {index + 1} de {layers.length}
              </p>
              <h2 id={layer.id}>{layer.title}</h2>
              <p className="layer__scene">{layer.scene}</p>
              <p>{layer.description}</p>
              <ul>
                {catalog.servicesOfLayer(layer).map((service) => (
                  <li key={service.slug}>
                    <Link to={`/solutions/${service.slug}`}>{service.title}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}

        <section className="dive" data-stage="core" aria-label="Dentro del núcleo" />

        {projects.map((project, index) => (
          <section
            key={project.slug}
            className={`layer stop${active === layers.length + 2 + index ? ' is-current' : ''}`}
            data-stage
            aria-labelledby={project.slug}
          >
            {/* Destino del enlace "Proyectos": el punto donde la cámara queda quieta. */}
            {index === 0 && <span id="proyectos" className="stop__anchor" />}
            <div className="layer__panel">
              <p className="eyebrow">
                Proyecto {index + 1} de {projects.length} · {project.industry}
              </p>
              <h2 id={project.slug}>{project.title}</h2>
              <p className="layer__scene">{project.subtitle}</p>
              <p>{project.summary}</p>
              <img className="stop__image" src={project.image} alt="" loading="lazy" />
              <p className="stop__tech">{project.tech}</p>
              <Link className="button button--solid" to={`/dossier/${project.slug}`}>
                Ver caso completo
              </Link>
            </div>
          </section>
        ))}

        <section
          className={`layer product${active === layers.length + 2 + projects.length ? ' is-current' : ''}`}
          data-stage
          aria-labelledby="titulo-producto"
        >
          <span id="zenith" className="stop__anchor" />
          <div className="product__stage">
            <div className="layer__panel">
              <p className="eyebrow">Nuestro producto</p>
              <h2 id="titulo-producto">{product.name}</h2>
              <p className="layer__scene">{product.tagline}</p>
              <div className="product__sectors" role="group" aria-label="Probar un ejemplo por rubro">
                {product.demos.map((example, index) => (
                  <button key={example.sector} type="button" aria-pressed={demo === index} onClick={() => setDemo(index)}>
                    {example.sector}
                  </button>
                ))}
              </div>
              <ul className="product__highlights">
                {product.highlights.map((highlight) => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>
              <a className="button button--solid" href={product.url} target="_blank" rel="noopener">
                Conocer {product.name} ↗
              </a>
            </div>
            <ProductPhone key={demo} product={product} demo={product.demos[demo]!} />
          </div>
        </section>
      </div>

      <Rail
        labels={[
          'Superficie',
          ...layers.map((layer) => layer.title),
          'El núcleo',
          ...projects.map((project) => project.title),
          product.name,
        ]}
        active={active}
        onSelect={goTo}
      />
    </div>
  );
}
