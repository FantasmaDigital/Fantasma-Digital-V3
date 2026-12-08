/** La señal que recorre la torre de arriba abajo, con estela, y los tirantes entre capas. */
import * as THREE from 'three';
import { cable, dotTexture, glow, mesh, metal } from './kit';
import { LAYER_HEIGHTS, PLATFORM_RADIUS } from './palette';

export interface Signal {
  group: THREE.Group;
  update(time: number, delta: number): void;
  send(): void;
  /** Oculta el cable central mientras la cámara entra en el núcleo. */
  retract(hidden: boolean): void;
}

const TOP = LAYER_HEIGHTS[0] + 11;
const TRAIL = 14;

export function createSignal(): Signal {
  const group = new THREE.Group();
  const line = mesh(new THREE.CylinderGeometry(0.022, 0.022, TOP, 6), glow(0xcfeaff, 1.6, 0.6), [0, TOP / 2, 0]);
  group.add(line);

  // Faro en la punta de la torre
  const beacon = new THREE.Group();
  beacon.position.y = TOP;
  beacon.add(mesh(new THREE.OctahedronGeometry(0.7, 0), glow(0xfab61e, 2.4)));
  const halo = mesh(new THREE.TorusGeometry(1.4, 0.03, 8, 64), glow(0xfab61e, 2));
  beacon.add(halo);
  group.add(beacon);

  // Tirantes que sostienen cada plataforma desde la superior
  for (let i = 0; i < LAYER_HEIGHTS.length; i++) {
    const lower = LAYER_HEIGHTS[i]!;
    const upper = i === 0 ? TOP : LAYER_HEIGHTS[i - 1]! - 1.9;
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.5;
      const edge = new THREE.Vector3(Math.cos(a) * (PLATFORM_RADIUS - 0.25), lower + 0.1, Math.sin(a) * (PLATFORM_RADIUS - 0.25));
      group.add(cable(edge, new THREE.Vector3(0, upper, 0), 0.25, 0.025));
    }
  }
  group.add(mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.4, 12), metal(), [0, 0.4, 0]));

  const material = new THREE.SpriteMaterial({ map: dotTexture(), blending: THREE.AdditiveBlending, depthWrite: false });
  material.color.setScalar(3);
  const pulses: { sprites: THREE.Sprite[]; y: number }[] = [];
  const send = () => {
    if (pulses.length >= 6) return;
    const sprites = Array.from({ length: TRAIL }, (_, i) => {
      const sprite = new THREE.Sprite(material);
      sprite.scale.setScalar(0.9 * (1 - i / TRAIL) + 0.08);
      group.add(sprite);
      return sprite;
    });
    pulses.push({ sprites, y: TOP });
  };

  let nextAutomatic = 0;
  return {
    group,
    send,
    retract(hidden) {
      line.visible = !hidden;
      pulses.forEach(({ sprites }) => sprites.forEach((sprite) => (sprite.material.visible = !hidden)));
    },
    update(time, delta) {
      beacon.rotation.y = time * 0.8;
      halo.rotation.x = Math.sin(time * 0.6) * 1.2;
      if (time > nextAutomatic) {
        send();
        nextAutomatic = time + 3.2;
      }
      for (let i = pulses.length - 1; i >= 0; i--) {
        const pulse = pulses[i]!;
        pulse.y -= delta * 13;
        pulse.sprites.forEach((sprite, k) => {
          sprite.position.set(0, pulse.y + k * 0.22, 0);
          sprite.visible = sprite.position.y <= TOP && sprite.position.y >= 0;
        });
        if (pulse.y < -TRAIL * 0.22) {
          pulse.sprites.forEach((sprite) => group.remove(sprite));
          pulses.splice(i, 1);
        }
      }
    },
  };
}
