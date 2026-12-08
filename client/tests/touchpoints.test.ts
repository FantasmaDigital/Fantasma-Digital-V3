import { describe, expect, it } from 'vitest';
import { allTouched, touch, untouched } from '../src/domain/touchpoints';

describe('puntos táctiles', () => {
  it('cuenta cada punto una sola vez', () => {
    expect(touch(touch(untouched(2), 1, 0), 1, 0)).toEqual([[], [0]]);
  });

  it('sabe cuándo se tocaron todos los de una capa', () => {
    const touched = [0, 1, 2].reduce((all, point) => touch(all, 0, point), untouched(2));
    expect(allTouched(touched, 0, 3)).toBe(true);
    expect(allTouched(touched, 1, 3)).toBe(false);
  });

  it('ignora capas que no existen', () => {
    const touched = untouched(1);
    expect(touch(touched, 5, 0)).toBe(touched);
  });
});
