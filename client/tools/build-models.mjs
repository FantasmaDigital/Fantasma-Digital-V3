/**
 * Genera los modelos .glb de las plataformas en public/models.
 * Uso: npm run models --workspace client
 *
 * Cada modelo mide 7 unidades de diámetro (lo marca su anillo exterior), apoya en y = 0
 * y trae una animación en bucle llamada "idle".
 */
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// El exportador usa FileReader, que Node no trae.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      this.onloadend?.();
    });
  }
};

const material = (name, options) => Object.assign(new THREE.MeshStandardMaterial(options), { name });
const STEEL = material('acero', { color: 0x9a9b9e, metalness: 0.85, roughness: 0.38 });
const DARK = material('acero-oscuro', { color: 0x2b2c30, metalness: 0.7, roughness: 0.5 });
const PAINT = material('pintura', { color: 0xc9c5bc, metalness: 0.25, roughness: 0.55 });
const SATIN = material('aluminio', { color: 0x55575d, metalness: 0.55, roughness: 0.72 });
const BRASS = material('laton', { color: 0xb8863b, metalness: 1, roughness: 0.3 });
const RUBBER = material('cable', { color: 0x101013, metalness: 0.1, roughness: 0.8 });
const AMBER = material('luz-ambar', { color: 0x000000, emissive: 0xfab61e, emissiveIntensity: 1.7 });
const LAMP = material('luz-calida', { color: 0x000000, emissive: 0xffdcae, emissiveIntensity: 1.1 });
const SCREEN = material('pantalla', { color: 0x07080c, emissive: 0x1b1812, metalness: 0.4, roughness: 0.15 });
const GLASS = material('cristal', {
  color: 0xdfe7ee, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false,
});

/** Las piezas pequeñas van sin bisel: no se aprecia y multiplica el peso. */
const box = (w, h, d, radius = 0.02) =>
  Math.min(w, h, d) < 0.04 || Math.max(w, h, d) < 0.2
    ? new THREE.BoxGeometry(w, h, d)
    : new RoundedBoxGeometry(w, h, d, 1, Math.min(radius, w / 2, h / 2, d / 2) * 0.99);
const cylinder = (top, bottom, height, sides = 32, open = false) =>
  new THREE.CylinderGeometry(top, bottom, height, sides, 1, open);
const torus = (radius, tube, sides = 72) => new THREE.TorusGeometry(radius, tube, tube < 0.03 ? 4 : 8, sides);
const sphere = (radius, detail = 24) => new THREE.SphereGeometry(radius, detail, Math.ceil(detail * 0.7));
const tube = (points, radius) =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
    points.length > 2 ? 16 : 1,
    radius,
    radius < 0.02 ? 4 : 8,
  );

/** Reúne piezas y las funde por material: pocas llamadas de dibujo aunque haya mucho detalle. */
function kit(name) {
  const group = new THREE.Group();
  group.name = name;
  const bins = new Map();
  const matrix = new THREE.Matrix4();
  const stack = [new THREE.Matrix4()];

  const add = (geometry, mat, position = [0, 0, 0], rotation = [0, 0, 0]) => {
    const copy = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    matrix.compose(
      new THREE.Vector3(...position),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
      new THREE.Vector3(1, 1, 1),
    );
    copy.applyMatrix4(stack.at(-1).clone().multiply(matrix));
    if (!bins.has(mat)) bins.set(mat, []);
    bins.get(mat).push(copy);
  };

  return {
    add,
    /** Dibuja las piezas de `draw` en un sistema local girado alrededor del eje vertical. */
    at(x, y, z, turn, draw) {
      const local = new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z);
      stack.push(stack.at(-1).clone().multiply(local));
      draw();
      stack.pop();
    },
    build() {
      for (const [mat, geometries] of bins) {
        // Sin texturas las UV sobran; unir vértices iguales reduce el archivo.
        const merged = mergeGeometries(geometries);
        merged.deleteAttribute('uv');
        group.add(new THREE.Mesh(mergeVertices(merged), mat));
      }
      return group;
    },
  };
}

/** Anillo que fija el tamaño del modelo, con balizas. */
function footing(k) {
  const flat = [Math.PI / 2, 0, 0];
  k.add(torus(3.45, 0.05, 72), DARK, [0, 0.05, 0], flat);
  k.add(torus(3.3, 0.012, 72), AMBER, [0, 0.05, 0], flat);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    k.add(cylinder(0.03, 0.045, 0.1, 8), STEEL, [Math.cos(a) * 3.4, 0.08, Math.sin(a) * 3.4]);
  }
}

/** Reparte `count` elementos en círculo, cada uno mirando hacia fuera (+z local). */
function circle(k, count, radius, offset, draw) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + offset;
    k.at(Math.cos(a) * radius, 0, Math.sin(a) * radius, Math.PI / 2 - a, () => draw(i));
  }
}

/** Pista de giro: `turns` vueltas completas en `seconds`; negativo gira al revés. */
function spin(node, axis, seconds, turns = 1) {
  const steps = 4 * Math.abs(turns);
  const times = [];
  const values = [];
  const base = node.quaternion.clone();
  const direction = new THREE.Vector3(...axis);
  for (let i = 0; i <= steps; i++) {
    times.push((i / steps) * seconds);
    const turn = new THREE.Quaternion().setFromAxisAngle(direction, i * (Math.PI / 2) * Math.sign(turns));
    values.push(...base.clone().multiply(turn).toArray());
  }
  return new THREE.QuaternionKeyframeTrack(`${node.name}.quaternion`, times, values);
}

/** Sube y baja suavemente, volviendo al punto de partida. */
function bob(node, height, seconds, phase = 0) {
  const times = [];
  const values = [];
  for (let i = 0; i <= 16; i++) {
    times.push((i / 16) * seconds);
    values.push(node.position.x, node.position.y + Math.sin((i / 16) * Math.PI * 2 + phase) * height, node.position.z);
  }
  return new THREE.VectorKeyframeTrack(`${node.name}.position`, times, values);
}

function interfaz() {
  const root = new THREE.Group();
  const k = kit('fijo');
  footing(k);

  // Puestos de trabajo con monitor, teclado y silla.
  circle(k, 5, 2.5, 0.3, (i) => {
    k.add(box(1.25, 0.07, 0.6), PAINT, [0, 0.78, 0]);
    for (const x of [-0.55, 0.55]) k.add(box(0.06, 0.75, 0.5), DARK, [x, 0.39, 0]);
    k.add(cylinder(0.025, 0.025, 0.2, 8), STEEL, [0, 0.9, -0.12]);
    k.add(box(0.95, 0.58, 0.05), DARK, [0, 1.28, -0.12]);
    k.add(box(0.88, 0.51, 0.01, 0.004), SCREEN, [0, 1.28, -0.09]);
    for (let row = 0; row < 4; row++) {
      const width = 0.25 + ((i * 3 + row * 5) % 7) * 0.07;
      k.add(box(width, 0.035, 0.005, 0.002), row ? LAMP : AMBER, [-0.38 + width / 2, 1.44 - row * 0.1, -0.082]);
    }
    k.add(box(0.5, 0.025, 0.18), DARK, [0, 0.83, 0.13]);
    k.add(box(0.46, 0.07, 0.44, 0.03), RUBBER, [0, 0.46, 0.55]);
    k.add(box(0.44, 0.55, 0.07, 0.03), RUBBER, [0, 0.83, 0.77]);
    k.add(cylinder(0.035, 0.035, 0.36, 10), STEEL, [0, 0.25, 0.55]);
    k.add(cylinder(0.24, 0.24, 0.03, 20), DARK, [0, 0.07, 0.55]);
  });

  // Teléfono gigante con la misma pantalla por las dos caras.
  k.add(cylinder(0.75, 0.95, 0.24, 48), DARK, [0, 0.12, 0]);
  k.add(torus(0.78, 0.02), AMBER, [0, 0.25, 0], [Math.PI / 2, 0, 0]);
  k.add(box(1.4, 2.7, 0.16, 0.14), STEEL, [0, 1.65, 0]);
  for (const turn of [0, Math.PI]) {
    k.at(0, 0, 0, turn, () => {
      k.add(box(1.26, 2.52, 0.02, 0.01), SCREEN, [0, 1.65, 0.085]);
      k.add(box(0.36, 0.07, 0.01, 0.004), RUBBER, [0, 2.84, 0.1]);
      k.add(box(1.05, 0.5, 0.01, 0.004), AMBER, [0, 2.42, 0.1]);
      for (const x of [-0.28, 0.28]) {
        for (const y of [1.84, 1.3]) {
          k.add(box(0.48, 0.44, 0.01, 0.004), DARK, [x, y, 0.1]);
          k.add(box(0.3, 0.04, 0.01, 0.002), LAMP, [x - 0.04, y - 0.12, 0.108]);
        }
      }
      k.add(box(1.05, 0.17, 0.01, 0.004), LAMP, [0, 0.72, 0.1]);
    });
  }
  root.add(k.build());

  // Ventanas flotantes que orbitan.
  const orbit = new THREE.Group();
  orbit.name = 'orbita';
  const tracks = [];
  for (let i = 0; i < 3; i++) {
    const card = kit(`ventana${i}`);
    card.add(box(0.9, 0.56, 0.025, 0.01), GLASS);
    card.add(box(0.9, 0.07, 0.03, 0.004), AMBER, [0, 0.25, 0]);
    for (let bar = 0; bar < 6; bar++) {
      const height = 0.08 + ((bar * 5 + i * 3) % 6) * 0.045;
      card.add(box(0.07, height, 0.03, 0.004), LAMP, [-0.3 + bar * 0.12, -0.22 + height / 2, 0]);
    }
    const node = card.build();
    const a = (i / 3) * Math.PI * 2;
    node.position.set(Math.cos(a) * 1.7, 2.9, Math.sin(a) * 1.7);
    node.rotation.y = Math.PI / 2 - a;
    orbit.add(node);
    tracks.push(bob(node, 0.18, 6, a));
  }
  root.add(orbit);
  tracks.push(spin(orbit, [0, 1, 0], 18));
  return { root, tracks };
}

function inteligencia() {
  const root = new THREE.Group();
  const k = kit('fijo');
  footing(k);

  const column = [[0, 0], [1.1, 0], [1.05, 0.2], [0.7, 0.35], [0.45, 0.8], [0.55, 1.05], [0.9, 1.25], [0, 1.25]];
  k.add(new THREE.LatheGeometry(column.map(([x, y]) => new THREE.Vector2(x, y)), 48), STEEL);
  k.add(torus(0.92, 0.035), AMBER, [0, 1.26, 0], [Math.PI / 2, 0, 0]);

  circle(k, 6, 0, 0, () => {
    k.add(tube([[0, 0.05, 2.3], [0, 1.2, 2.15], [0, 2.1, 1.75]], 0.07), DARK);
    k.add(box(0.34, 0.1, 0.34), STEEL, [0, 0.05, 2.3]);
    k.add(sphere(0.09, 12), AMBER, [0, 2.1, 1.75]);
  });
  k.add(sphere(1.35, 48), GLASS, [0, 2.65, 0]);

  // Gabinetes de cómputo y sus cables hasta la columna.
  circle(k, 8, 2.85, 0.39, (i) => {
    k.add(box(0.62, 0.95, 0.5, 0.05), DARK, [0, 0.48, 0]);
    k.add(box(0.5, 0.06, 0.4), STEEL, [0, 0.99, 0]);
    for (let row = 0; row < 6; row++) {
      k.add(box(0.46, 0.03, 0.012, 0.004), STEEL, [0, 0.18 + row * 0.12, 0.258]);
      k.add(box(0.05, 0.03, 0.014, 0.004), (row + i) % 3 ? LAMP : AMBER, [0.17, 0.23 + row * 0.12, 0.26]);
    }
    k.add(tube([[0, 0.2, -0.27], [i % 2 ? 0.25 : -0.25, 0.06, -0.9], [0, 0.07, -1.5], [0, 0.22, -1.85]], 0.035), RUBBER);
  });
  root.add(k.build());

  const brain = kit('nucleo');
  brain.add(sphere(0.46, 48), AMBER);
  const net = new THREE.IcosahedronGeometry(0.95, 1);
  const edges = new THREE.EdgesGeometry(net).attributes.position;
  const nodes = new Set();
  for (let i = 0; i < edges.count; i += 2) {
    const from = new THREE.Vector3().fromBufferAttribute(edges, i);
    const to = new THREE.Vector3().fromBufferAttribute(edges, i + 1);
    brain.add(tube([from.toArray(), to.toArray()], 0.009), BRASS);
    for (const point of [from, to]) {
      const key = point.toArray().map((n) => n.toFixed(2)).join();
      if (nodes.has(key)) continue;
      nodes.add(key);
      brain.add(sphere(0.045, 8), LAMP, point.toArray());
    }
  }
  const core = brain.build();
  core.position.y = 2.65;
  root.add(core);

  const tracks = [spin(core, [0, 1, 0], 16)];
  [[1.55, [1, 0, 0], 9], [1.75, [0, 1, 0], 13], [1.95, [0, 0, 1], 18]].forEach(([radius, axis, seconds], i) => {
    const ring = kit(`aro${i}`);
    ring.add(torus(radius, 0.05, 72), BRASS);
    ring.add(torus(radius - 0.07, 0.012, 72), DARK);
    ring.add(sphere(0.11, 16), AMBER, [radius, 0, 0]);
    ring.add(sphere(0.08, 12), STEEL, [-radius, 0, 0]);
    const node = ring.build();
    node.position.y = 2.65;
    node.rotation.set(i * 0.9, i * 0.5, 0);
    root.add(node);
    tracks.push(spin(node, axis, seconds));
  });
  return { root, tracks };
}

function datos() {
  const root = new THREE.Group();
  const k = kit('fijo');
  footing(k);
  const flat = [Math.PI / 2, 0, 0];

  const tank = (radius, height) => {
    k.add(cylinder(radius * 1.08, radius * 1.12, 0.2, 40), DARK, [0, 0.1, 0]);
    k.add(cylinder(radius, radius, height, 48), PAINT, [0, 0.2 + height / 2, 0]);
    k.add(new THREE.SphereGeometry(radius, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.42, 1), STEEL, [0, 0.2 + height, 0]);
    for (let y = 0.2; y <= height + 0.21; y += height / 4) k.add(torus(radius * 1.012, 0.028), STEEL, [0, y, 0], flat);
    k.add(cylinder(0.07, 0.07, 0.2, 12), DARK, [0, 0.2 + height + radius * 0.42, 0]);
    k.add(box(0.06, height * 0.62, 0.03), AMBER, [0, 0.2 + height * 0.45, radius + 0.012]);
  };

  tank(1.05, 2.9);
  // Pasarela con barandal alrededor del depósito central.
  k.add(new THREE.RingGeometry(1.06, 1.5, 48).rotateX(-Math.PI / 2), DARK, [0, 1.75, 0]);
  k.add(torus(1.5, 0.022), STEEL, [0, 2.17, 0], flat);
  circle(k, 18, 1.5, 0, () => k.add(cylinder(0.015, 0.015, 0.42, 6), STEEL, [0, 1.96, 0]));
  // Escalera.
  k.at(0, 0, 0, 0.7, () => {
    for (const x of [-0.17, 0.17]) k.add(cylinder(0.02, 0.02, 3.1, 8), STEEL, [x, 1.55, 1.56]);
    for (let y = 0.2; y < 3; y += 0.2) k.add(cylinder(0.014, 0.014, 0.34, 6), STEEL, [0, y, 1.56], [0, 0, Math.PI / 2]);
  });

  circle(k, 4, 2.6, 0.75, (i) => {
    tank(0.58, 1.35 + (i % 2) * 0.55);
    const top = 1.55 + (i % 2) * 0.55;
    k.add(tube([[0, top + 0.2, 0], [0, top + 0.85, -0.45], [0, 3.05, -1.35], [0, 2.75, -1.62]], 0.07), STEEL);
    for (const [y, z] of [[top + 0.46, -0.1], [3.02, -1.3]]) k.add(torus(0.09, 0.028, 20), BRASS, [0, y, z], [1.1, 0, 0]);
    k.add(tube([[0.2, 0.55, -0.5], [0.3, 0.4, -1], [0.1, 0.45, -1.5]], 0.09), DARK);
  });
  root.add(k.build());

  const tracks = [];
  for (let i = 0; i < 4; i++) {
    const valve = kit(`valvula${i}`);
    valve.add(torus(0.2, 0.025, 32), BRASS);
    for (const a of [0, Math.PI / 3, (Math.PI * 2) / 3]) valve.add(box(0.4, 0.028, 0.028, 0.01), BRASS, [0, 0, 0], [0, 0, a]);
    valve.add(sphere(0.05, 10), AMBER);
    const node = valve.build();
    const a = (i / 4) * Math.PI * 2 + 0.75;
    node.position.set(Math.cos(a) * 3.22, 0.78, Math.sin(a) * 3.22);
    node.rotation.y = Math.PI / 2 - a;
    root.add(node);
    tracks.push(spin(node, [0, 0, 1], 6 + i, i % 2 ? -1 : 1));
  }
  const level = kit('nivel');
  level.add(torus(1.09, 0.02), AMBER, [0, 0, 0], flat);
  const band = level.build();
  band.position.y = 1.1;
  root.add(band);
  tracks.push(bob(band, 0.5, 5));
  return { root, tracks };
}

function infraestructura() {
  const root = new THREE.Group();
  const k = kit('fijo');
  footing(k);
  const flat = [Math.PI / 2, 0, 0];

  // El centro queda libre: por ahí entra la cámara al núcleo.
  circle(k, 10, 2.8, 0, (i) => {
    k.add(box(0.82, 2.05, 0.62, 0.04), DARK, [0, 1.07, 0]);
    k.add(box(0.88, 0.08, 0.68), STEEL, [0, 0.05, 0]);
    k.add(box(0.88, 0.07, 0.68), STEEL, [0, 2.13, 0]);
    for (const x of [-0.36, 0.36]) k.add(box(0.03, 1.9, 0.03), STEEL, [x, 1.08, 0.32]);
    for (let row = 0; row < 12; row++) {
      const y = 0.24 + row * 0.15;
      k.add(box(0.66, 0.11, 0.02, 0.008), RUBBER, [0, y, 0.315]);
      for (let v = 0; v < 5; v++) k.add(box(0.012, 0.07, 0.008, 0.003), STEEL, [-0.28 + v * 0.05, y, 0.33]);
      if ((row + i) % 4) k.add(box(0.035, 0.025, 0.01, 0.003), (row * 3 + i) % 5 ? LAMP : AMBER, [0.26, y, 0.33]);
      k.add(box(0.035, 0.025, 0.01, 0.003), AMBER, [0.18, y, 0.33]);
    }
    k.add(torus(0.22, 0.025, 32), STEEL, [0, 2.22, 0], flat);
  });
  for (const [radius, y] of [[2.35, 2.35], [2.2, 2.28]]) k.add(torus(radius, 0.045, 72), RUBBER, [0, y, 0], flat);
  circle(k, 10, 2.42, 0.31, () => k.add(cylinder(0.025, 0.025, 2.3, 8), STEEL, [0, 1.15, 0]));
  root.add(k.build());

  const tracks = [];
  for (let i = 0; i < 10; i++) {
    const fan = kit(`ventilador${i}`);
    fan.add(cylinder(0.05, 0.05, 0.05, 12), STEEL);
    for (let blade = 0; blade < 5; blade++) {
      fan.at(0, 0, 0, (blade / 5) * Math.PI * 2, () => fan.add(box(0.17, 0.008, 0.075, 0.003), STEEL, [0.11, 0, 0], [0.4, 0, 0]));
    }
    const node = fan.build();
    const a = (i / 10) * Math.PI * 2;
    node.position.set(Math.cos(a) * 2.8, 2.2, Math.sin(a) * 2.8);
    root.add(node);
    tracks.push(spin(node, [0, 1, 0], 4, 4));
  }
  // Mástiles y antenas van juntos: la escena los oculta al entrar al núcleo.
  const masts = kit('retraible');
  circle(masts, 2, 2.9, 1.25, () => masts.add(cylinder(0.05, 0.09, 3.2, 12), STEEL, [0, 1.6, 0]));
  const retractable = masts.build();
  root.add(retractable);
  for (let i = 0; i < 2; i++) {
    const antenna = kit(`antena${i}`);
    antenna.add(new THREE.SphereGeometry(0.6, 32, 10, 0, Math.PI * 2, 0, Math.PI / 3.4).rotateX(-Math.PI / 2), PAINT, [0, 0, 0.55]);
    antenna.add(cylinder(0.015, 0.015, 0.45, 8), STEEL, [0, 0, 0.2], [Math.PI / 2, 0, 0]);
    antenna.add(sphere(0.06, 10), AMBER, [0, 0, 0.45]);
    antenna.add(box(0.18, 0.18, 0.18), DARK);
    const node = antenna.build();
    const a = (i / 2) * Math.PI * 2 + 1.25;
    node.position.set(Math.cos(a) * 2.9, 3.3, Math.sin(a) * 2.9);
    retractable.add(node);
    tracks.push(spin(node, [0, 1, 0], 12, i ? -1 : 1));
  }
  return { root, tracks };
}

/**
 * La bola del fondo del túnel. La luz va pintada en los vértices (material sin iluminación),
 * así se ve como una esfera con volumen sin añadir luces a la escena.
 */
function nucleo() {
  const root = new THREE.Group();
  const geometry = new THREE.SphereGeometry(1, 128, 96);
  const normals = geometry.attributes.normal;
  const colors = new Float32Array(normals.count * 3);
  const light = new THREE.Vector3(-0.5, 0.75, -0.45).normalize();
  const deep = new THREE.Color(0x6e3a02);
  const gold = new THREE.Color(0xfab61e);
  const shine = new THREE.Color(0xfff3d6);
  const normal = new THREE.Vector3();
  const color = new THREE.Color();
  for (let i = 0; i < normals.count; i++) {
    normal.fromBufferAttribute(normals, i);
    const lit = Math.max(normal.dot(light), 0);
    color.copy(deep).lerp(gold, Math.min(lit * 1.25 + 0.12, 1)).lerp(shine, lit ** 12);
    color.multiplyScalar(1 + lit ** 24 * 0.9).toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.deleteAttribute('uv');
  const ball = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, name: 'esfera' }));
  ball.name = 'bola';
  root.add(ball);

  const glowing = new THREE.MeshBasicMaterial({ color: 0xfab61e, name: 'aro' });
  const tracks = [[1.45, [1, 0, 0], 7], [1.72, [0, 0, 1], 11]].map(([radius, axis, seconds], i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.018, 8, 160), glowing);
    ring.name = `orbita${i}`;
    ring.rotation.set(Math.PI / 2 + (i ? -0.45 : 0.35), i * 0.4, 0);
    root.add(ring);
    return spin(ring, axis, seconds);
  });
  return { root, tracks };
}

/** Placa con esquinas redondeadas, centrada y mirando a +z. */
function slab(width, height, depth, radius, bevel = 0.03) {
  const [x, y] = [width / 2 - bevel, height / 2 - bevel];
  const r = radius - bevel;
  const shape = new THREE.Shape()
    .moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0)
    .lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2)
    .lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI)
    .lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 12,
  }).translate(0, 0, -depth / 2 + bevel);
}

// Equipos donde se muestran los proyectos. El origen es el centro de la pantalla,
// que la escena pinta encima (medidas en infrastructure/three/showcase.ts).
function telefono() {
  const k = kit('cuerpo');
  k.add(slab(3.0, 6.0, 0.32, 0.46), STEEL, [0, 0, -0.17]);
  k.add(slab(2.9, 5.9, 0.04, 0.42, 0.01), RUBBER, [0, 0, -0.015]);
  for (const [x, y, height] of [[-1.52, 1.6, 0.4], [-1.52, 0.95, 0.75], [-1.52, 0.05, 0.75], [1.52, 1.0, 1.0]]) {
    k.add(box(0.07, height, 0.14), STEEL, [x, y, -0.17]);
  }
  k.add(slab(1.25, 1.25, 0.1, 0.3), DARK, [0.62, 2.1, -0.36]);
  for (const [x, y] of [[0.35, 2.37], [0.35, 1.83], [0.9, 2.1]]) {
    k.add(cylinder(0.22, 0.22, 0.1, 32), STEEL, [x, y, -0.43], [Math.PI / 2, 0, 0]);
    k.add(cylinder(0.14, 0.14, 0.11, 32), SCREEN, [x, y, -0.45], [Math.PI / 2, 0, 0]);
  }
  // Base de carga.
  k.add(cylinder(1.15, 1.35, 0.3, 48), DARK, [0, -3.2, -0.17]);
  k.add(torus(1.17, 0.025), AMBER, [0, -3.05, -0.17], [Math.PI / 2, 0, 0]);
  k.add(cylinder(0.5, 0.8, 0.7, 32), DARK, [0, -3.65, -0.17]);
  return { root: new THREE.Group().add(k.build()), tracks: [] };
}

function laptop() {
  const k = kit('cuerpo');
  // Tapa.
  k.add(slab(9.2, 5.0, 0.14, 0.22), SATIN, [0, 0, -0.09]);
  k.add(slab(9.08, 4.88, 0.03, 0.18, 0.008), RUBBER, [0, 0, -0.012]);
  k.add(cylinder(0.09, 0.09, 7.4, 20), DARK, [0, -2.52, -0.03], [0, 0, Math.PI / 2]);
  // Base, acostada hacia quien mira.
  const flat = [-Math.PI / 2, 0, 0];
  k.add(slab(9.2, 3.5, 0.2, 0.24), SATIN, [0, -2.66, 1.75], flat);
  k.add(slab(8.3, 1.9, 0.02, 0.1, 0.005), DARK, [0, -2.555, 1.15], flat);
  for (let row = 0; row < 5; row++) {
    for (let key = 0; key < 14; key++) {
      k.add(box(0.5, 0.04, 0.28), RUBBER, [-3.77 + key * 0.58, -2.54, 0.44 + row * 0.355]);
    }
  }
  k.add(slab(2.7, 1.1, 0.015, 0.1, 0.004), DARK, [0, -2.553, 2.78], flat);
  k.add(box(1.1, 0.05, 0.04), AMBER, [0, -2.66, 3.505]);
  return { root: new THREE.Group().add(k.build()), tracks: [] };
}

const exporter = new GLTFExporter();
const folder = new URL('../public/models/', import.meta.url);

for (const [name, build] of Object.entries({ interfaz, inteligencia, datos, infraestructura, nucleo, telefono, laptop })) {
  const { root, tracks } = build();
  root.name = name;
  const animations = tracks.length ? [new THREE.AnimationClip('idle', -1, tracks)] : [];
  const glb = await exporter.parseAsync(root, { binary: true, animations });
  writeFileSync(new URL(`${name}.glb`, folder), Buffer.from(glb));

  let triangles = 0;
  root.traverse((object) => (triangles += object.isMesh ? object.geometry.index.count / 3 : 0));
  console.log(`${name}.glb  ${(glb.byteLength / 1024).toFixed(0)} KB  ${Math.round(triangles)} triángulos`);
}
