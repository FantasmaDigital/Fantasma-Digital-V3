import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = resolve(import.meta.dirname, '../src');

/** Qué capas puede importar cada capa. Las dependencias apuntan hacia el dominio. */
const ALLOWED: Record<string, string[]> = {
  domain: ['domain'],
  application: ['application', 'domain'],
  infrastructure: ['infrastructure', 'application', 'domain'],
  presentation: ['presentation', 'application', 'domain', 'app/container'],
};

const sources = (folder: string): string[] =>
  readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file))
    .map((file) => join(folder, file));

describe('arquitectura en capas', () => {
  for (const [layer, allowed] of Object.entries(ALLOWED)) {
    it(`${layer} solo depende de: ${allowed.join(', ')}`, () => {
      const violations = sources(join(SRC, layer)).flatMap((file) =>
        [...readFileSync(file, 'utf8').matchAll(/(?:from\s+|import\()\s*'(\.[^']+)'/g)]
          .map((match) => relative(SRC, resolve(dirname(file), match[1]!)).split(sep).join('/'))
          .filter((target) => !allowed.some((a) => target === a || target.startsWith(`${a}/`)))
          .map((target) => `${relative(SRC, file)} -> ${target}`),
      );
      expect(violations).toEqual([]);
    });
  }
});
