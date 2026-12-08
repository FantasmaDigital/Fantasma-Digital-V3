/** Estaciones flotantes alrededor de la torre, unidas a ella por cables. */
import * as THREE from 'three';
import { around, cable, glow, mesh, metal, ring, type Animated } from './kit';
import { PALETTE } from './palette';

type Gadget = (accent: number) => { group: THREE.Group; update(time: number): void };

const dish: Gadget = (accent) => {
  const group = new THREE.Group();
  const head = new THREE.Group();
  head.position.y = 2.4;
  const bowl = mesh(new THREE.SphereGeometry(1.7, 32, 12, 0, Math.PI * 2, 0, Math.PI / 3.2), metal(0x949597, 0.35));
  (bowl.material as THREE.Material).side = THREE.DoubleSide;
  bowl.rotation.x = -Math.PI / 2.4;
  bowl.position.z = 1.2;
  head.add(bowl, mesh(new THREE.SphereGeometry(0.16, 10, 10), glow(accent, 5), [0, 0.5, 0.8]));
  group.add(mesh(new THREE.CylinderGeometry(0.2, 0.45, 2.4, 12), metal(), [0, 1.2, 0]), head);
  return { group, update: (time) => void (head.rotation.y = Math.sin(time * 0.25) * 1.6) };
};

const cluster: Gadget = (accent) => {
  const group = new THREE.Group();
  const leds: THREE.Mesh[] = [];
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    const radius = 0.35 + i * 0.13;
    const height = 0.7 + ((i * 7) % 5) * 0.34;
    const [x, z] = [Math.cos(a) * radius, Math.sin(a) * radius];
    group.add(mesh(new THREE.BoxGeometry(0.42, height, 0.42), metal(0x3a3b3f), [x, height / 2, z]));
    const top = mesh(new THREE.BoxGeometry(0.26, 0.05, 0.26), glow(accent, 3), [x, height + 0.04, z]);
    leds.push(top);
    group.add(top);
  }
  return { group, update: (time) => leds.forEach((led, i) => (led.visible = Math.sin(time * 2.5 + i * 1.7) > -0.4)) };
};

const crane: Gadget = (accent) => {
  const group = new THREE.Group();
  const arm = new THREE.Group();
  arm.position.y = 3.4;
  arm.add(mesh(new THREE.BoxGeometry(3.6, 0.12, 0.12), metal(), [1, 0, 0]));
  arm.add(mesh(new THREE.BoxGeometry(0.55, 0.4, 0.4), metal(), [-0.9, -0.1, 0]));
  const line = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.8, 5), metal(), [2.5, -0.9, 0]);
  const load = mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), glow(accent, 1.8), [2.5, -2, 0]);
  arm.add(line, load);
  group.add(mesh(new THREE.CylinderGeometry(0.1, 0.16, 3.4, 8), metal(), [0, 1.7, 0]), arm);
  return {
    group,
    update(time) {
      arm.rotation.y = time * 0.18;
      load.rotation.y = time;
    },
  };
};

const orb: Gadget = (accent) => {
  const group = new THREE.Group();
  const sphere = mesh(new THREE.SphereGeometry(0.85, 24, 18), metal(0x7d7f83, 0.15), [0, 1.9, 0]);
  const halo = ring(1.35, 0.05, glow(accent, 3), 1.9);
  const second = ring(1.6, 0.025, metal(), 1.9);
  group.add(sphere, halo, second, mesh(new THREE.CylinderGeometry(0.35, 0.7, 1.1, 16), metal(), [0, 0.55, 0]));
  return {
    group,
    update(time) {
      halo.rotation.x = Math.PI / 2 + Math.sin(time * 0.8) * 0.5;
      second.rotation.set(time * 0.5, time * 0.3, 0);
    },
  };
};

const horn: Gadget = (accent) => {
  const group = new THREE.Group();
  const bell = mesh(new THREE.CylinderGeometry(1.25, 0.25, 1.5, 32, 1, true), metal(0x4a4b4f), [0, 1.7, 0.4]);
  (bell.material as THREE.Material).side = THREE.DoubleSide;
  bell.rotation.x = Math.PI / 2;
  const waves = [0, 1, 2].map(() => {
    const wave = mesh(new THREE.TorusGeometry(1, 0.025, 6, 48), glow(accent, 3), [0, 1.7, 1.2]);
    group.add(wave);
    return wave;
  });
  group.add(bell, mesh(new THREE.CylinderGeometry(0.22, 0.4, 1.4, 10), metal(), [0, 0.7, 0]));
  return {
    group,
    update(time) {
      waves.forEach((wave, i) => {
        const t = (time * 0.45 + i / 3) % 1;
        wave.position.z = 1.2 + t * 2.4;
        wave.scale.setScalar((0.5 + t * 1.3) * (1 - t * t));
      });
    },
  };
};

const turbine: Gadget = (accent) => {
  const group = new THREE.Group();
  const rotor = new THREE.Group();
  rotor.position.set(0, 4, 0.25);
  const blade = new THREE.BoxGeometry(0.16, 2, 0.04);
  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i / 3) * Math.PI * 2;
    arm.add(mesh(blade, metal(0xc2c2c0, 0.4), [0, 1, 0]));
    rotor.add(arm);
  }
  rotor.add(mesh(new THREE.SphereGeometry(0.16, 10, 10), glow(accent, 3)));
  group.add(mesh(new THREE.CylinderGeometry(0.08, 0.2, 4, 10), metal(), [0, 2, 0]), rotor);
  return { group, update: (time) => void (rotor.rotation.z = time * 1.6) };
};

const STATIONS: { gadget: Gadget; angle: number; radius: number; accent: number }[] = [
  { gadget: orb, angle: 3.05, radius: 22, accent: PALETTE.lamp },
  { gadget: cluster, angle: 3.65, radius: 19, accent: PALETTE.steel },
  { gadget: horn, angle: 4.3, radius: 22, accent: PALETTE.amber },
  { gadget: crane, angle: 4.95, radius: 18, accent: PALETTE.amber },
  { gadget: dish, angle: 5.55, radius: 22, accent: PALETTE.steel },
  { gadget: turbine, angle: 6.55, radius: 36, accent: PALETTE.amber },
];

export function createStations(): Animated {
  const group = new THREE.Group();

  const stations = STATIONS.map(({ gadget, angle, radius, accent }, i) => {
    const float = new THREE.Group();
    float.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    float.add(mesh(new THREE.CylinderGeometry(2.7, 2.2, 0.8, 40), metal(), [0, 0.15, 0]));
    float.add(ring(2.72, 0.05, glow(accent, 2.6), 0.56), ring(2.9, 0.18, metal(0x141415, 0.85), 0.1));
    float.add(around(28, 2.45, 0.82, new THREE.CylinderGeometry(0.02, 0.02, 0.55, 5), metal()));
    float.add(ring(2.45, 0.022, metal(), 1.1));
    float.add(around(6, 2.45, 1.2, new THREE.SphereGeometry(0.07, 8, 8), glow(accent, 4)));
    const device = gadget(accent);
    device.group.position.y = 0.55;
    float.add(device.group);
    group.add(float);

    const from = float.position.clone().setY(0.5);
    const to = new THREE.Vector3(Math.cos(angle) * 4.6, 1.8, Math.sin(angle) * 4.6);
    group.add(cable(from, to, 2.1, 0.09));
    const curve = new THREE.QuadraticBezierCurve3(from, from.clone().lerp(to, 0.5).setY(-0.95), to);
    const packet = mesh(new THREE.SphereGeometry(0.17, 8, 8), glow(accent, 5));
    group.add(packet);
    return { float, device, packet, curve, phase: i * 1.37 };
  });

  return {
    group,
    update(time) {
      for (const { float, device, packet, curve, phase } of stations) {
        float.position.y = Math.sin(time * 0.9 + phase) * 0.16;
        float.rotation.z = Math.sin(time * 0.7 + phase) * 0.018;
        float.rotation.x = Math.cos(time * 0.6 + phase) * 0.018;
        device.update(time + phase);
        curve.getPoint((time * 0.22 + phase) % 1, packet.position);
      }
    },
  };
}
