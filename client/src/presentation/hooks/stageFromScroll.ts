/** Fracción de cada tramo en la que la cámara permanece quieta junto a una capa. */
const DWELL = 0.2;

/**
 * Convierte la posición de scroll en una etapa continua.
 * `anchors[i]` es el scroll en el que la sección `i` está centrada.
 */
export function stageFromScroll(scroll: number, anchors: readonly number[]): number {
  const last = anchors.length - 1;
  if (last < 0 || scroll <= anchors[0]!) return 0;
  if (scroll >= anchors[last]!) return last;

  let index = 0;
  while (scroll > anchors[index + 1]!) index++;

  const progress = (scroll - anchors[index]!) / (anchors[index + 1]! - anchors[index]!);
  return index + Math.min(Math.max((progress - DWELL) / (1 - DWELL * 2), 0), 1);
}
