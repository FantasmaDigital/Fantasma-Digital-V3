/** Raíz de composición: el único lugar donde se eligen las implementaciones concretas. */
import { createCatalog } from '../application/catalog';
import { createSubmitProjectRequest } from '../application/submitProjectRequest';
import { StaticContentRepository } from '../infrastructure/content/StaticContentRepository';
import { WebAudioAmbient } from '../infrastructure/audio/WebAudioAmbient';
import type { AmbientSound } from '../application/sound';
import { HttpProjectRequestGateway } from '../infrastructure/http/HttpProjectRequestGateway';

const apiUrl = import.meta.env.VITE_API_URL || '/api/projects/submit';

/** El motor 3D se descarga aparte para no retrasar el primer pintado. */
export const loadScene = () => import('../infrastructure/three/SceneEngine').then((m) => m.createScene);

export const ambientSound: AmbientSound = new WebAudioAmbient();
export const catalog = createCatalog(new StaticContentRepository());
export const submitProjectRequest = createSubmitProjectRequest(new HttpProjectRequestGateway(apiUrl));
