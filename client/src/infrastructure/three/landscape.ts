/** Horizonte: volcanes salvadoreños, San Salvador iluminada, barcos y aves. */
import * as THREE from 'three';
import { glow, mesh, metal } from './kit';
import { loadModel } from './models';

export interface Landscape {
  group: THREE.Group;
  update(time: number, night: number): void;
}

/** Cordillera, volcanes, costa y ciudad vienen del modelo paisaje.glb. */
function terrain() {
  const group = new THREE.Group();
  const materials = new Map<string, THREE.MeshBasicMaterial>();

  loadModel('paisaje.glb')
    .then(({ model }) => {
      model.traverse((object) => {
        const material = (object as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (!material) return;
        // La neblina ya está pintada en el modelo.
        material.fog = false;
        materials.set(material.name, material);
      });
      group.add(model);
    })
    .catch((error: unknown) => console.warn('No se pudo cargar el paisaje', error));

  return {
    group,
    update(night: number) {
      materials.get('terreno')?.color.setScalar(1 - night * 0.68);
      materials.get('edificios')?.color.setScalar(1 - night * 0.5);
      materials.get('ventanas')?.color.setScalar(0.55 + night * 0.75);
    },
  };
}

/** Farolas a lo largo de las calles, que titilan con el aire. */
function streetLights(count: number) {
  const random = mulberry(7);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const tones = [0xff9a3c, 0xffc27a, 0xf2f0ea].map((c) => new THREE.Color(c));
  for (let i = 0; i < count; i++) {
    // Avenidas paralelas a la orilla; la primera es el malecón.
    const road = Math.floor(random() * random() * 6);
    const x = -45 + random() * 350;
    const depth = 0.03 + road * 0.16 + random() * 0.012;
    const height = 0.5 + depth ** 1.6 * 10;
    positions.set([x, height, -169 + x * x * 0.0006 - depth * 78], i * 3);
    const tone = tones[Math.floor(random() * random() * tones.length)]!;
    colors.set([tone.r, tone.g, tone.b], i * 3);
    seeds[i] = random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));

  const uniforms = { time: { value: 0 }, night: { value: 0 }, pixelRatio: { value: 1 } };
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform float time, night, pixelRatio;
        attribute float seed;
        varying vec3 vColor;
        void main() {
          float twinkle = 0.8 + 0.2 * sin(time * (0.6 + seed * 3.0) + seed * 60.0);
          vColor = color * twinkle * (0.8 + night * 1.6) * (0.5 + seed);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = (1.0 + seed * 1.2) * pixelRatio;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        void main() {
          float falloff = smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5));
          gl_FragColor = vec4(vColor * falloff, 1.0);
        }`,
    }),
  );
  return { points, uniforms };
}

function mulberry(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function boats() {
  const group = new THREE.Group();
  const hull = new THREE.CapsuleGeometry(0.55, 2.6, 4, 10);
  const lamp = new THREE.SphereGeometry(0.18, 8, 8);
  const fleet = [
    { radius: 52, speed: 0.021, phase: 0.4 },
    { radius: 78, speed: -0.014, phase: 2.6 },
    { radius: 105, speed: 0.009, phase: 4.4 },
  ].map((route) => {
    const boat = new THREE.Group();
    const body = mesh(hull, metal(0x26262a), [0, 0.35, 0]);
    body.rotation.x = Math.PI / 2;
    body.scale.set(1, 1, 0.5);
    boat.add(body, mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), metal(), [0, 1.6, 0]));
    boat.add(mesh(lamp, glow(0xffd9a0, 4), [0, 2.9, 0]));
    group.add(boat);
    return { boat, ...route };
  });

  return {
    group,
    update(time: number) {
      for (const { boat, radius, speed, phase } of fleet) {
        const a = phase + time * speed;
        boat.position.set(Math.cos(a) * radius, Math.sin(time * 1.3 + phase) * 0.12, Math.sin(a) * radius - 20);
        boat.rotation.y = -a + (speed > 0 ? 0 : Math.PI);
      }
    },
  };
}

/** Bandada que cruza el cielo batiendo las alas. */
function birds(count: number) {
  const group = new THREE.Group();
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1.1, 0, 0.15, 0, 0, 0.45], 3));
  const material = new THREE.MeshBasicMaterial({ color: 0x120a10, side: THREE.DoubleSide });
  const flock = Array.from({ length: count }, (_, i) => {
    const bird = new THREE.Group();
    const left = new THREE.Mesh(wing, material);
    const right = new THREE.Mesh(wing, material);
    right.scale.x = -1;
    bird.add(left, right);
    const row = Math.ceil(i / 2);
    bird.position.set(row * 3.2 * (i % 2 ? 1 : -1), Math.sin(i * 2.3), row * 2.6);
    group.add(bird);
    return { left, right, phase: i * 0.7 };
  });

  return {
    group,
    update(time: number) {
      group.position.set(((time * 3.2 + 90) % 260) - 130, 40 + Math.sin(time * 0.25) * 3, -70);
      group.rotation.y = -Math.PI / 2;
      for (const { left, right, phase } of flock) {
        const flap = Math.sin(time * 6 + phase) * 0.6;
        left.rotation.z = flap;
        right.rotation.z = -flap;
      }
    },
  };
}

export function createLandscape({ mobile, pixelRatio }: { mobile: boolean; pixelRatio: number }): Landscape {
  const land = terrain();
  const streets = streetLights(mobile ? 700 : 1500);
  streets.uniforms.pixelRatio.value = pixelRatio;
  const fleet = boats();
  const flock = birds(11);
  const group = new THREE.Group();
  group.add(land.group, streets.points, fleet.group, flock.group);

  return {
    group,
    update(time, night) {
      land.update(night);
      streets.uniforms.time.value = time;
      streets.uniforms.night.value = night;
      fleet.update(time);
      flock.update(time);
    },
  };
}
