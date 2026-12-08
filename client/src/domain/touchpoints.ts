/** Los puntos que el visitante ya tocó en cada capa. */
export type Touched = readonly (readonly number[])[];

export const untouched = (layers: number): Touched => Array.from({ length: layers }, () => []);

export function touch(touched: Touched, layer: number, point: number): Touched {
  if (!touched[layer] || touched[layer].includes(point)) return touched;
  return touched.map((points, i) => (i === layer ? [...points, point] : points));
}

export const allTouched = (touched: Touched, layer: number, points: number) => (touched[layer]?.length ?? 0) >= points;
