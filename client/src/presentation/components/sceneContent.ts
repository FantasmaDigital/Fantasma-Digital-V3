/** Traduce el catálogo a lo que necesita el mundo 3D. */
import { catalog } from '../../app/container';
import type { SceneProject } from '../../application/scene';

export const sceneProjects = (): SceneProject[] =>
  catalog.projects().map(({ title, image, display, tech }) => ({
    title,
    image,
    display,
    tags: tech.split('/').map((tag) => tag.trim()),
  }));
