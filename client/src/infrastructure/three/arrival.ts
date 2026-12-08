/**
 * La salida del núcleo: desde la torre corre la energía por el mar hasta cada proyecto y
 * los va encendiendo, vistos todos desde arriba antes de bajar al primero.
 */
import * as THREE from 'three';
import { dotTexture } from './kit';
import { PALETTE } from './palette';
import { screenFrame } from './showcase';

const SEGMENTS = 80;
const SIDES = 6;
const clamp = THREE.MathUtils.clamp;

/** Vista alta con la torre en el centro y todas las islas delante. */
export function revealShot(aspect: number, projects: number) {
  const portrait = aspect < 0.9;
  const middle = new THREE.Vector3();
  for (let i = 0; i < projects; i++) middle.add(screenFrame(i).out);
  middle.normalize();
  return {
    position: middle.multiplyScalar(portrait ? 112 : 76).setY(portrait ? 68 : 44),
    target: new THREE.Vector3(0, portrait ? 7 : 6, 0),
  };
}

const light = (color: number, power: number) => {
  const material = new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
  material.color.set(color).multiplyScalar(power);
  return material;
};

export function createArrival(projects: number) {
  const group = new THREE.Group();
  group.visible = false;

  const routes = Array.from({ length: projects }, (_, i) => {
    const { centre, out, right } = screenFrame(i);
    const end = centre.clone().setY(0.9).addScaledVector(out, -6);
    const curve = new THREE.QuadraticBezierCurve3(
      out.clone().multiplyScalar(5).setY(0.9),
      out.clone().multiplyScalar(12).addScaledVector(right, 4).setY(0.9),
      end,
    );
    const trail = new THREE.Mesh(new THREE.TubeGeometry(curve, SEGMENTS, 0.16, SIDES), light(PALETTE.amber, 1.6));
    const head = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: dotTexture(), color: 0xffd98a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      }),
    );
    // Ondas en el agua y columna de luz que anuncian que la isla se encendió.
    const waves = [0, 1, 2].map(() => {
      const wave = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 96), light(PALETTE.amber, 1.5));
      wave.position.set(centre.x, 0.5, centre.z);
      wave.rotation.x = -Math.PI / 2;
      return wave;
    });
    const column = new THREE.Mesh(new THREE.CylinderGeometry(5.9, 5.9, 22, 48, 1, true), light(PALETTE.amber, 0.5));
    column.position.set(centre.x, 11.5, centre.z);
    // La columna se apaga hacia arriba.
    column.material.alphaMap = canvasFade();
    group.add(trail, head, column, ...waves);
    return { curve, trail, head, waves, column };
  });

  return {
    group,
    /** `progress` recorre la salida de 0 a 1; `strength` apaga el efecto al seguir de largo. */
    update(time: number, progress: number, strength: number) {
      group.visible = progress > 0 && strength > 0.01;
      if (!group.visible) return;
      routes.forEach(({ curve, trail, head, waves, column }, i) => {
        const run = clamp((progress - 0.04 - i * 0.08) / 0.3, 0, 1);
        const lit = clamp((run - 0.92) / 0.08, 0, 1);
        trail.geometry.setDrawRange(0, Math.floor(run * SEGMENTS) * SIDES * 6);
        trail.material.opacity = strength * (0.75 + Math.sin(time * 5 - i) * 0.2);
        curve.getPoint(run, head.position);
        head.scale.setScalar(run > 0 && run < 1 ? 4.5 : 2);
        head.material.opacity = run > 0 ? strength : 0;
        waves.forEach((wave, j) => {
          const t = (time * 0.4 + j / waves.length) % 1;
          wave.scale.setScalar(6 + t * 9);
          wave.material.opacity = lit * (1 - t) * strength;
        });
        column.material.opacity = lit * strength * 0.5;
        column.scale.y = 0.2 + lit * 0.8;
        column.position.y = 0.5 + column.scale.y * 11;
      });
    },
  };
}

/** Degradado vertical para `alphaMap`: opaco abajo, nada arriba. */
function canvasFade(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 128;
  const context = canvas.getContext('2d')!;
  const gradient = context.createLinearGradient(0, 0, 0, 128);
  gradient.addColorStop(0, '#000');
  gradient.addColorStop(1, '#fff');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 4, 128);
  return new THREE.CanvasTexture(canvas);
}
