import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { fitToPlatform, parseManifest } from '../src/infrastructure/three/models';

describe('parseManifest', () => {
  it('completa los valores por defecto de una entrada válida', () => {
    expect(parseManifest({ layers: { datos: { file: 'datos.glb' } } })).toEqual({
      datos: { file: 'datos.glb', replaces: 'all', scale: 1, rotation: 0, lift: 0 },
    });
  });

  it('descarta capas desconocidas y rutas fuera de la carpeta de modelos', () => {
    const layers = {
      sotano: { file: 'a.glb' },
      interfaz: { file: '../secreto.glb' },
      datos: { file: 'https://otro.sitio/a.glb' },
      infraestructura: { file: 'notas.txt' },
    };
    expect(parseManifest({ layers })).toEqual({});
    expect(parseManifest(null)).toEqual({});
  });
});

describe('fitToPlatform', () => {
  it('escala el modelo al diámetro de la plataforma, centrado y apoyado en la base', () => {
    const box = new THREE.Box3(new THREE.Vector3(0, 1, 0), new THREE.Vector3(20, 11, 10));
    const entry = { file: 'a.glb', replaces: 'content' as const, scale: 1, rotation: 0, lift: 0 };
    const { scale, position } = fitToPlatform(box, entry);

    expect(scale).toBeCloseTo(0.35);
    expect(position.x).toBeCloseTo(-3.5);
    expect(position.y).toBeCloseTo(-0.35);
    expect(position.z).toBeCloseTo(-1.75);
  });
});

describe('modelos publicados', () => {
  const read = (file: string) => readFileSync(new URL(`../public/models/${file}`, import.meta.url));
  const manifest = parseManifest(JSON.parse(read('manifest.json').toString()));

  it('declara un .glb válido y animado para cada capa', () => {
    expect(Object.keys(manifest)).toHaveLength(4);
    for (const { file } of Object.values(manifest)) {
      const glb = read(file);
      expect(glb.toString('ascii', 0, 4)).toBe('glTF');
      const json = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
      expect(json.animations?.[0]?.channels.length).toBeGreaterThan(0);
    }
  });

  it('incluye el paisaje y los equipos de los proyectos', () => {
    for (const file of ['paisaje.glb', 'telefono.glb', 'laptop.glb']) {
      expect(read(file).toString('ascii', 0, 4)).toBe('glTF');
    }
  });
});
