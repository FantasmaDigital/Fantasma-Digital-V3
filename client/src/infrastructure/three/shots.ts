/** Encuadres de la cámara: el viaje de la portada y el recorrido alrededor de un caso. */
import * as THREE from 'three';
import { LAYER_HEIGHTS } from './palette';
import { screenFrame } from './showcase';

export interface Shot {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

/**
 * Portada: vista general, una por capa y una por proyecto.
 * En pantallas anchas el texto va a la izquierda y el sujeto a la derecha; en vertical, arriba.
 */
export function journeyShots(aspect: number, projects: number): Shot[] {
  const portrait = aspect < 0.9;
  const distance = portrait ? 27 : 14.5;
  const shift = portrait ? 0 : -4.5;
  const drop = portrait ? -5 : 0;

  const overview: Shot = {
    position: new THREE.Vector3(0, portrait ? 40 : 31, portrait ? 112 : 72),
    target: new THREE.Vector3(0, portrait ? 17 : 17.5, 0),
  };
  const layers = LAYER_HEIGHTS.map((y, i): Shot => ({
    position: new THREE.Vector3(shift * 0.3 + (portrait ? 0 : i % 2 ? 2.2 : -0.7), y + (i === 3 ? 7 : 5.2), distance),
    target: new THREE.Vector3(shift, y + (portrait ? 1.6 : 1.1) + drop, 0),
  }));
  const islands = Array.from({ length: projects }, (_, i): Shot => {
    const { centre, out, right } = screenFrame(i);
    const aside = portrait ? 0 : -3.9;
    return {
      position: centre.clone().addScaledVector(out, portrait ? 27 : 15).addScaledVector(right, aside * 0.5)
        .setY(centre.y + 1.2),
      target: centre.clone().addScaledVector(right, aside).setY(centre.y + (portrait ? -6 : -0.2)),
    };
  });
  return [overview, ...layers, ...islands];
}

/** Ángulo alrededor de la pantalla, distancia y altura de cada capítulo intermedio. */
const CHAPTER_VIEWS = [
  [0.4, 14, 0.6],
  [-0.5, 14, 3],
  [0.1, 19, 11],
  [-0.85, 16, 1.6],
  [0.8, 17, 4.5],
] as const;

/** Caso de estudio: portada de frente, un ángulo por capítulo y un alejamiento final. */
export function caseShots(aspect: number, project: number, chapters: number): Shot[] {
  const portrait = aspect < 0.9;
  const { centre, out } = screenFrame(project);
  const up = new THREE.Vector3(0, 1, 0);

  const view = (angle: number, distance: number, height: number, side: number, lower = 0): Shot => {
    const direction = out.clone().applyAxisAngle(up, angle);
    const right = new THREE.Vector3(direction.z, 0, -direction.x);
    const reach = portrait ? distance * 1.9 : distance;
    // Desplaza el encuadre para dejar sitio al texto.
    const offset = right.clone().multiplyScalar(portrait ? 0 : -distance * side);
    return {
      position: centre.clone().addScaledVector(direction, reach).add(offset).addScaledVector(up, height),
      target: centre.clone().add(offset).addScaledVector(up, -(portrait ? distance * 0.45 : lower)),
    };
  };

  return Array.from({ length: chapters }, (_, i) => {
    if (i === 0) return view(0, 21, 2.5, 0, 3.2);
    if (i === chapters - 1) return view(0.15, 36, 10, 0.22);
    const [angle, distance, height] = CHAPTER_VIEWS[(i - 1) % CHAPTER_VIEWS.length]!;
    return view(angle, distance, height, 0.3);
  });
}
