/** Caso de estudio inmersivo: la cámara rodea la isla del proyecto mientras se lee. */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { catalog } from '../../app/container';
import type { Project } from '../../domain/models';
import { storyChapters } from '../../domain/projectStory';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useImmersiveScene } from '../hooks/useImmersiveScene';
import { sceneProjects } from './sceneContent';
import { Loader, Rail } from './SceneChrome';

interface Stop {
  label: string;
  content: ReactNode;
}

function stopsOf(project: Project, next: Project): Stop[] {
  const story = storyChapters(project.story).map(({ title, text }) => ({
    label: title,
    content: (
      <>
        <p className="eyebrow">{project.title}</p>
        <h2>{title}</h2>
        <p className="layer__scene">{text}</p>
      </>
    ),
  }));
  const features = project.features.map((feature) => ({
    label: feature.title,
    content: (
      <>
        <p className="eyebrow">Ingeniería</p>
        <h2 className="case__heading">{feature.title}</h2>
        <p>{feature.description}</p>
        <ul className="tags">
          {feature.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </>
    ),
  }));

  return [
    ...story,
    {
      label: 'Resultados',
      content: (
        <>
          <p className="eyebrow">{project.title}</p>
          <h2>Resultados</h2>
          <ul className="case__metrics">
            {project.metrics.map((metric) => (
              <li key={metric.label}>
                <strong>{metric.value}</strong>
                <span>{metric.label}</span>
              </li>
            ))}
          </ul>
        </>
      ),
    },
    ...features,
    {
      label: 'Cierre',
      content: (
        <>
          <p className="eyebrow">{project.title}</p>
          <p className="case__quote">{project.quote}</p>
          <div className="case__actions">
            <Link className="button button--solid" to={`/dossier/${next.slug}`}>
              Siguiente: {next.title} →
            </Link>
            <Link className="button" to="/intake">
              Iniciar proyecto
            </Link>
          </div>
          <Link className="link" to="/#proyectos">
            ← Volver a los proyectos
          </Link>
        </>
      ),
    },
  ];
}

export function CaseStudy({ project }: { project: Project }) {
  const projects = catalog.projects();
  const index = projects.findIndex((item) => item.slug === project.slug);
  const stops = stopsOf(project, projects[(index + 1) % projects.length]!);
  const labels = [project.title, ...stops.map((stop) => stop.label)];

  useDocumentMeta(project.title, project.summary, `/dossier/${project.slug}`);
  const { root, canvas, status, active, goTo } = useImmersiveScene({
    options: () => ({
      layerLabels: catalog.layers().map((layer) => layer.title),
      projects: sceneProjects(),
      focus: { project: index, stops: labels.length },
    }),
    onStage: (stage, container) => container.style.setProperty('--hero', String(Math.max(1 - stage * 2.2, 0))),
  });

  return (
    <div className="journey case" ref={root} data-status={status}>
      <div className="journey__stage" aria-hidden="true">
        <canvas ref={canvas} />
        <div className="journey__shade" />
        <Loader status={status} />
      </div>

      <div className="journey__content">
        <header className="case__hero" data-stage>
          <p className="eyebrow">{project.industry}</p>
          <h1>{project.title}</h1>
          <p className="case__subtitle">{project.subtitle}</p>
          <p className="stop__tech">{project.tech}</p>
          <img className="stop__image" src={project.image} alt={project.title} />
          <button className="button button--solid" type="button" onClick={() => goTo(1)}>
            Entrar en el caso
          </button>
        </header>

        {stops.map((stop, i) => (
          <section
            key={stop.label}
            className={`layer${active === i + 1 ? ' is-current' : ''}`}
            data-stage
            aria-label={stop.label}
          >
            <div className="layer__panel">{stop.content}</div>
          </section>
        ))}
      </div>

      <Rail labels={labels} active={active} onSelect={goTo} />
    </div>
  );
}
