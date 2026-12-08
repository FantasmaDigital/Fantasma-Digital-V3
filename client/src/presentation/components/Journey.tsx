/** La portada inmersiva: mundo 3D fijo y secciones que mueven la cámara al hacer scroll. */
import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { catalog } from '../../app/container';
import { CORE_EXIT, type ImmersiveScene } from '../../application/scene';
import { allTouched, touch, untouched } from '../../domain/touchpoints';
import { useImmersiveScene } from '../hooks/useImmersiveScene';
import { sceneProjects } from './sceneContent';
import { Hotspots } from './Hotspots';
import { ProductPhone } from './ProductPhone';
import { ZenithMark } from './ZenithMark';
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
  /** En móvil la demostración se abre sobre la torre; en escritorio siempre está a la vista. */
  const [trying, setTrying] = useState(false);
  const [touched, setTouched] = useState(() => untouched(layers.length));
  const world = useRef<ImmersiveScene>(null);

  const { root, canvas, status, active, goTo } = useImmersiveScene({
    options: () => ({
      layerLabels: catalog.layers().map((layer) => layer.title),
      projects: sceneProjects(),
      product: true,
    }),
    onReady: (scene, container) => {
      world.current = scene;
      scene.onTargets((points) => {
        const wide = window.innerWidth > 860;
        // Que no tapen el texto: a la derecha en escritorio, arriba en móvil.
        const left = wide ? Math.min(window.innerWidth * 0.56, 760) : 72;
        const bottom = window.innerHeight * (wide ? 0.72 : 0.42);
        container.querySelectorAll<HTMLElement>('[data-hotspot]').forEach((button, i) => {
          const { x, y, focus } = points[i]!;
          const half = button.offsetWidth / 2 + 8;
          const px = Math.min(Math.max(x, left, half), window.innerWidth - Math.max(half, wide ? 60 : 8));
          const py = Math.min(Math.max(y, 100), bottom);
          button.style.opacity = String(focus);
          button.style.visibility = focus > 0.3 ? 'visible' : 'hidden';
          button.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -50%)`;
        });
      });
    },
    onStage: (stage, container) => {
      const fromCore = stage - catalog.layers().length;
      container.style.setProperty('--hero', String(Math.max(1 - stage * 2.2, 0)));
      // Destello al cruzar el portal, rótulo dentro del núcleo y luz al salir.
      container.style.setProperty('--flash', pulse(fromCore, 0.43, 0.16));
      container.style.setProperty('--inside', pulse(fromCore, 0.8, 0.35));
      container.style.setProperty('--exit', pulse(fromCore, 1 + CORE_EXIT, 0.22));
      // Rótulo de capítulo mientras se ven todos los proyectos desde arriba.
      const exit = (fromCore - 1 - CORE_EXIT) / (1 - CORE_EXIT);
      const reveal = Math.min((exit - 0.06) / 0.14, (0.72 - exit) / 0.14, 1);
      container.style.setProperty('--reveal', String(Math.max(reveal, 0)));
      container.toggleAttribute('data-revealing', exit > 0 && exit < 0.7);
    },
    onTap: (scene) => {
      const picked = scene.projectAt();
      if (picked !== null) navigate(`/dossier/${catalog.projects()[picked]!.slug}`);
      return picked !== null;
    },
  });

  const explore = (layer: number, point: number) => {
    const next = touch(touched, layer, point);
    if (next === touched) return;
    setTouched(next);
    world.current?.hit(layer, point, allTouched(next, layer, layers[layer]!.touchpoints.length));
  };

  return (
    <div className="journey" ref={root} data-status={status}>
      <div className="journey__stage" aria-hidden="true">
        <canvas ref={canvas} />
        <div className="journey__shade" />
        <div className="journey__flash" />
        <div className="journey__exit" />
        <div className="journey__reveal">
          <p className="eyebrow">Del núcleo al mundo real</p>
          <p className="journey__chapter">Proyectos</p>
          <p className="journey__names">{projects.map((project) => project.title).join(' · ')}</p>
        </div>
        <div className="journey__inside">
          <p className="eyebrow">Dentro del núcleo</p>
          <p>Lo que no ves es lo que sostiene todo</p>
        </div>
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
          className={`layer product${active === layers.length + 2 + projects.length ? ' is-current' : ''}${trying ? ' is-trying' : ''}`}
          data-stage
          aria-labelledby="titulo-producto"
        >
          <span id="zenith" className="stop__anchor" />
          <div className="product__stage">
            <div className="layer__panel">
              <p className="eyebrow">Nuestro producto</p>
              <h2 id="titulo-producto">
                <ZenithMark className="product__mark" />
                {product.name}
              </h2>
              <p className="layer__scene">{product.tagline}</p>
              <ul className="product__highlights">
                {product.highlights.map((highlight) => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>
              <div className="product__actions">
                <button className="button button--solid product__try" type="button" onClick={() => setTrying(true)}>
                  Probar la demo
                </button>
                <a className="button product__more" href={product.url} target="_blank" rel="noopener">
                  Conocer {product.name} ↗
                </a>
              </div>
            </div>
            <button className="product__back" type="button" onClick={() => setTrying(false)}>
              ← Volver a la torre
            </button>
            <ProductPhone key={demo} product={product} selected={demo} onSelect={setDemo} />
          </div>
        </section>
      </div>

      {status === 'ready' && (
        <Hotspots layers={layers} current={active - 1} touched={touched} onTouch={explore} />
      )}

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
