/** Plataforma detallada: casco, cubierta, barandal, faroles, rótulo, operarios y drones. */
import * as THREE from 'three';
import { around, canvasTexture, glow, mesh, metal, ring, type Animated } from './kit';
import { PLATFORM_RADIUS as R } from './palette';

function nameBand(label: string, accent: number): THREE.Mesh {
  const texture = canvasTexture(2048, 64, (context) => {
    context.font = "900 44px 'Big Shoulders Display', 'Arial Narrow', sans-serif";
    context.textBaseline = 'middle';
    context.textAlign = 'center';
    context.fillStyle = `#${accent.toString(16).padStart(6, '0')}`;
    for (let i = 0; i < 4; i++) context.fillText(`${label.toUpperCase()}  ◆`, 256 + i * 512, 34);
  });
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
  material.color.setScalar(1.8);
  return mesh(new THREE.CylinderGeometry(R + 0.03, R + 0.03, 0.46, 96, 1, true), material, [0, -0.24, 0]);
}

export function createPlatform(label: string, accent: number): Animated {
  const group = new THREE.Group();
  const steel = metal();
  const dark = metal(0x2c2c2e, 0.6);

  const profile = [
    [1.2, -1.25], [2.6, -1.15], [4.55, -0.62], [R, -0.48], [R, 0], [R - 0.2, 0.08], [3.9, 0.08], [3.8, -0.02],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  group.add(mesh(new THREE.LatheGeometry(profile, 96), steel));
  group.add(nameBand(label, accent));

  const deck = mesh(new THREE.RingGeometry(1.15, 3.8, 72, 1), dark, [0, -0.02, 0]);
  deck.rotation.x = -Math.PI / 2;
  group.add(deck);
  group.add(ring(R, 0.045, glow(accent, 2.6), 0.02), ring(3.85, 0.025, glow(accent, 2), 0.09));
  group.add(ring(2.5, 0.015, glow(accent, 1.3), 0.0), ring(1.15, 0.16, steel, 0.02));
  group.add(ring(2.7, 0.07, dark, -1.1), ring(4.35, 0.06, steel, -0.7));

  // Barandal
  group.add(around(72, R - 0.22, 0.34, new THREE.CylinderGeometry(0.018, 0.018, 0.52, 5), steel));
  group.add(ring(R - 0.22, 0.022, steel, 0.6), ring(R - 0.22, 0.012, steel, 0.4));
  // Remaches, placas radiales, rejillas y faroles
  group.add(around(96, R - 0.1, 0.09, new THREE.SphereGeometry(0.03, 6, 6), steel));
  group.add(around(24, 3.1, 0.0, new THREE.BoxGeometry(1.2, 0.035, 0.06), steel));
  group.add(around(40, 4.38, 0.12, new THREE.BoxGeometry(0.24, 0.09, 0.14), dark));
  group.add(around(8, R - 0.22, 0.95, new THREE.SphereGeometry(0.075, 10, 10), glow(accent, 4)));
  group.add(around(8, R - 0.22, 0.75, new THREE.CylinderGeometry(0.025, 0.025, 0.4, 6), steel));
  group.add(around(6, 3.3, 0.14, new THREE.BoxGeometry(0.5, 0.3, 0.7), steel));
  group.add(around(6, 3.3, 0.31, new THREE.BoxGeometry(0.3, 0.02, 0.45), glow(accent, 1.6)));
  // Nervaduras inferiores y núcleo
  group.add(around(16, 2.9, -0.98, new THREE.BoxGeometry(3.2, 0.1, 0.1), dark));
  group.add(mesh(new THREE.CylinderGeometry(0.9, 0.45, 0.9, 24), steel, [0, -1.6, 0]));
  group.add(ring(0.72, 0.04, glow(accent, 3), -1.75));
  group.add(mesh(new THREE.SphereGeometry(0.28, 16, 12), glow(accent, 3), [0, -2.12, 0]));

  // Mástiles con antena
  const beacons: THREE.Mesh[] = [];
  for (const [angle, height] of [[0.7, 2.1], [2.6, 1.4], [4.5, 1.8]] as const) {
    const mast = new THREE.Group();
    mast.position.set(Math.cos(angle) * 4.35, 0, Math.sin(angle) * 4.35);
    mast.add(mesh(new THREE.CylinderGeometry(0.03, 0.06, height, 8), steel, [0, height / 2, 0]));
    mast.add(mesh(new THREE.BoxGeometry(0.5, 0.03, 0.03), steel, [0, height * 0.75, 0]));
    const beacon = mesh(new THREE.SphereGeometry(0.08, 8, 8), glow(0xffdcae, 5), [0, height + 0.06, 0]);
    mast.add(beacon);
    beacons.push(beacon);
    group.add(mast);
  }

  // Operarios diminutos que recorren la cubierta
  const body = new THREE.CapsuleGeometry(0.08, 0.2, 3, 8);
  const head = new THREE.SphereGeometry(0.075, 8, 8);
  const skin = metal(0x97989a, 0.7);
  const workers = Array.from({ length: 5 }, (_, i) => {
    const worker = new THREE.Group();
    worker.add(mesh(body, skin, [0, 0.2, 0]), mesh(head, skin, [0, 0.47, 0]));
    worker.add(mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), glow(accent, 3), [0, 0.24, 0.085]));
    group.add(worker);
    return { worker, radius: 2.1 + (i % 3) * 0.55, speed: (0.07 + i * 0.016) * (i % 2 ? -1 : 1), phase: i * 1.9 };
  });

  // Drones en órbita
  const rotor = new THREE.CircleGeometry(0.17, 12);
  const drones = Array.from({ length: 3 }, (_, i) => {
    const drone = new THREE.Group();
    drone.add(mesh(new THREE.SphereGeometry(0.13, 12, 8), steel), mesh(new THREE.BoxGeometry(0.7, 0.025, 0.05), steel));
    drone.add(mesh(new THREE.SphereGeometry(0.045, 8, 8), glow(accent, 5), [0, -0.12, 0]));
    for (const side of [-0.35, 0.35]) {
      const disc = mesh(rotor, glow(0xd5dbe2, 1, 0.18), [side, 0.05, 0]);
      disc.rotation.x = -Math.PI / 2;
      drone.add(disc);
    }
    group.add(drone);
    return { drone, radius: 5.8 + i * 0.5, speed: 0.35 - i * 0.09, phase: i * 2.2, height: 1.2 + i * 1.1 };
  });

  return {
    group,
    update(time) {
      beacons.forEach((beacon, i) => (beacon.visible = Math.sin(time * 2.4 + i * 2) > -0.2));
      for (const { worker, radius, speed, phase } of workers) {
        const a = phase + time * speed;
        worker.position.set(Math.cos(a) * radius, Math.abs(Math.sin(time * 6 + phase)) * 0.025, Math.sin(a) * radius);
        worker.rotation.y = -a + (speed > 0 ? 0 : Math.PI);
      }
      for (const { drone, radius, speed, phase, height } of drones) {
        const a = phase + time * speed;
        drone.position.set(Math.cos(a) * radius, height + Math.sin(time * 1.7 + phase) * 0.25, Math.sin(a) * radius);
        drone.rotation.set(0, -a, Math.sin(time * 2 + phase) * 0.12);
      }
    },
  };
}
