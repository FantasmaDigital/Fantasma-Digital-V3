/**
 * La torre de Zenith, el producto propio y última parada del recorrido. Emerge del mar al
 * llegar. El teléfono interactivo es HTML y queda a su derecha.
 */
import * as THREE from 'three';
import { ZENITH_MARK } from '../../domain/zenithMark';
import { around, cable, canvasTexture, glow, mesh, metal, ring } from './kit';
import { PALETTE, PLATFORM_RADIUS } from './palette';
import { createPlatform } from './platform';

/** Pie de la torre, sobre el mar y apartado de las islas de los proyectos. */
const BASE = new THREE.Vector3(34, 0, 34);
/** Visto desde fuera, con el sol fuera del encuadre. */
const FACING = new THREE.Vector3(0.96, 0, 0.28).normalize();
const RIGHT = new THREE.Vector3(FACING.z, 0, -FACING.x);

const LEVELS = [
  { label: 'WhatsApp', height: 3, scale: 0.92 },
  { label: 'Agenda y pedidos', height: 11, scale: 0.78 },
  { label: 'Zenith', height: 19, scale: 0.66 },
] as const;
const TOP = 26;
const SUNK = 34;

/** En pantallas anchas la torre queda entre el texto y el teléfono; en verticales, arriba del texto. */
export const productShot = (aspect: number) => {
  const portrait = aspect < 0.9;
  const aside = portrait ? 0 : -1.2;
  const centre = BASE.clone().addScaledVector(RIGHT, aside);
  return {
    position: centre.clone().addScaledVector(FACING, portrait ? 82 : 41).setY(14),
    target: centre.clone().setY(portrait ? 1 : 13.2),
  };
};

const bubble = (tail: number, fill: string, ink: string) =>
  canvasTexture(256, 176, (context) => {
    context.fillStyle = fill;
    context.beginPath();
    context.roundRect(8, 8, 240, 130, 46);
    context.fill();
    context.beginPath();
    context.moveTo(tail, 120);
    context.lineTo(tail, 170);
    context.lineTo(tail + (tail < 128 ? 50 : -50), 136);
    context.fill();
    context.fillStyle = ink;
    for (const x of [78, 128, 178]) {
      context.beginPath();
      context.arc(x, 74, 15, 0, Math.PI * 2);
      context.fill();
    }
  });

const logo = () =>
  canvasTexture(256, 256, (context) => {
    context.scale(256 / 120, 256 / 120);
    context.fillStyle = '#fab61e';
    context.fill(new Path2D(ZENITH_MARK.bubble));
    context.fillStyle = '#040406';
    context.fill(new Path2D(ZENITH_MARK.letter));
  });

/** Fuste de celosía: cuatro columnas con travesaños y diagonales. */
function lattice(from: number, to: number): THREE.Group {
  const group = new THREE.Group();
  const steel = metal();
  const half = 0.9;
  const corners = [[-half, -half], [half, -half], [half, half], [-half, half]] as const;
  for (const [x, z] of corners)
    group.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, to - from, 8), steel, [x, (from + to) / 2, z]));
  const step = 2;
  for (let y = from, i = 0; y + step <= to; y += step, i++)
    corners.forEach(([x, z], side) => {
      const [nx, nz] = corners[(side + 1) % 4]!;
      const a = new THREE.Vector3(x, y, z);
      group.add(cable(a, new THREE.Vector3(nx, y, nz), 0, 0.035));
      group.add(cable(a, new THREE.Vector3(nx, y + step, nz), 0, 0.025));
    });
  return group;
}

export function createProduct() {
  const group = new THREE.Group();
  const tower = new THREE.Group();
  tower.position.copy(BASE);
  tower.rotation.y = Math.atan2(FACING.x, FACING.z);
  group.add(tower);

  const amber = glow(PALETTE.amber, 2.6);

  // Cimiento flotante, fuste y plataformas con su rótulo.
  tower.add(mesh(new THREE.CylinderGeometry(4.4, 5.2, 1.4, 48), metal(0x2c2c2e, 0.6), [0, 0.2, 0]));
  tower.add(ring(5.25, 0.06, amber, 0.35));
  tower.add(lattice(0.8, LEVELS[2].height));
  const platforms = LEVELS.map(({ label, height, scale }) => {
    const platform = createPlatform(label, PALETTE.amber);
    platform.group.position.y = height;
    platform.group.scale.setScalar(scale);
    tower.add(platform.group);
    return platform;
  });
  // Tirantes desde la cubierta superior hasta el cimiento.
  const reach = PLATFORM_RADIUS * LEVELS[2].scale * 0.9;
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const [x, z] = [Math.cos(a), Math.sin(a)];
    tower.add(
      cable(new THREE.Vector3(x * reach, LEVELS[2].height, z * reach), new THREE.Vector3(x * 4.8, 0.9, z * 4.8), 0.4),
    );
  }

  // Antena de remate, con la señal que sale de ella.
  const deck = LEVELS[2].height;
  tower.add(mesh(new THREE.CylinderGeometry(0.08, 0.45, TOP - deck, 12), metal(), [0, (TOP + deck) / 2, 0]));
  tower.add(around(8, 1.6, deck + 0.3, new THREE.BoxGeometry(0.3, 0.55, 0.4), metal(0x3a3b3f)));
  const beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: logo(), fog: false, transparent: true }));
  beacon.position.y = TOP;
  beacon.scale.setScalar(4.2);
  tower.add(beacon);
  const waves = Array.from({ length: 3 }, () => {
    const wave = ring(1, 0.02, glow(PALETTE.amber, 2.2, 1), TOP);
    tower.add(wave);
    return wave;
  });
  // Pulsos que suben por el fuste.
  const pulses = Array.from({ length: 4 }, () => {
    const pulse = mesh(new THREE.SphereGeometry(0.2, 12, 10), glow(PALETTE.amber, 5));
    tower.add(pulse);
    return pulse;
  });

  const client = new THREE.SpriteMaterial({ map: bubble(50, '#2b333c', '#aeb6bf'), fog: false, transparent: true });
  const answer = new THREE.SpriteMaterial({ map: bubble(206, '#fab61e', '#1a1408'), fog: false, transparent: true });
  const messages = Array.from({ length: 8 }, (_, i) => {
    const sprite = new THREE.Sprite((i % 2 ? answer : client).clone());
    tower.add(sprite);
    return sprite;
  });

  return {
    group,
    /** `rise` va de 0 (sumergida) a 1 (en su sitio). */
    update(time: number, rise: number) {
      tower.position.y = -(1 - rise) * SUNK;
      platforms.forEach((platform, i) => platform.update(time + i * 3, 0));
      waves.forEach((wave, i) => {
        const t = (time * 0.35 + i / waves.length) % 1;
        wave.scale.setScalar(0.4 + t * 3.2);
        (wave.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.8;
      });
      pulses.forEach((pulse, i) => {
        const t = (time * 0.16 + i / pulses.length) % 1;
        pulse.position.set(0, 1 + t * (TOP - 1), 0.95 * (1 - Math.max(0, t - 0.7) / 0.3));
      });
      // Mensajes que suben alrededor de la torre y se desvanecen.
      messages.forEach((sprite, i) => {
        const t = (time * 0.05 + i / messages.length) % 1;
        const side = i % 2 ? 1 : -1;
        sprite.position.set(side * (4.6 + ((i * 7) % 5) * 0.35), 4 + t * 22, (i % 3) - 1);
        sprite.scale.set(1, 0.69, 1).multiplyScalar(0.9 + (i % 3) * 0.25);
        sprite.material.opacity = Math.sin(t * Math.PI) * 0.85;
      });
    },
  };
}
