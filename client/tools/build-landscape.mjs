/**
 * Genera public/models/paisaje.glb: cordillera, volcanes, costa y ciudad con ventanas.
 * La luz y la neblina van pintadas en los vértices (material sin iluminación): se ve
 * con volumen a cientos de metros sin coste de luces en el navegador.
 * Uso: npm run models --workspace client
 */
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      this.onloadend?.();
    });
  }
};

// ---------- Ruido ----------
const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const noise = (x, y) => {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - ix, y - iy];
  const [u, v] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
  const low = THREE.MathUtils.lerp(hash(ix, iy), hash(ix + 1, iy), u);
  const high = THREE.MathUtils.lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), u);
  return THREE.MathUtils.lerp(low, high, v);
};
const fbm = (x, y, octaves = 5) => {
  let value = 0;
  for (let i = 0, a = 0.5; i < octaves; i++, a *= 0.5, x *= 2.03, y *= 2.03) value += noise(x, y) * a;
  return value;
};
/** Crestas afiladas, como las cárcavas de un volcán. */
const ridged = (x, y) => 1 - Math.abs(noise(x, y) * 2 - 1);

let seed = 11;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- Color ----------
const SUN = new THREE.Vector3(-0.42, 0.18, -0.9).normalize();
const SIDE = new THREE.Vector3(-0.9, 0.35, 0.25).normalize();
const color = (hex) => new THREE.Color(hex);
const FOREST = color(0x182015);
const SCRUB = color(0x2c2517);
const ROCK = color(0x362a24);
const ASH = color(0x1e1a1b);
const WARM = color(0xd9743a);
const SKY = color(0x45466e);
const HAZE = color(0x7a3f33);

/** Pinta el relieve según altura, pendiente, orientación al sol y distancia. */
function paint(geometry, { top, haze, mist }) {
  geometry.computeVertexNormals();
  const { position, normal } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  const n = new THREE.Vector3();
  const base = new THREE.Color();
  const light = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    n.fromBufferAttribute(normal, i);
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const height = THREE.MathUtils.clamp(y / top, 0, 1);
    const patch = fbm(x * 0.09, z * 0.09 + y * 0.05);

    base.copy(FOREST).lerp(SCRUB, THREE.MathUtils.smoothstep(height + (patch - 0.5) * 0.9, 0.2, 0.55));
    base.lerp(ROCK, THREE.MathUtils.smoothstep(height + (patch - 0.5) * 0.7, 0.5, 0.82));
    base.lerp(ASH, THREE.MathUtils.smoothstep(height, 0.82, 1) * 0.8);
    base.multiplyScalar(0.65 + fbm(x * 0.4, z * 0.4 + y * 0.35, 3) * 0.8);

    // Luz rasante del atardecer en las laderas que miran al oeste y relleno azulado del cielo.
    const sun = Math.max(n.dot(SIDE), 0) ** 1.5 * 0.75 + Math.max(n.dot(SUN), 0) * 0.5;
    light.copy(SKY).multiplyScalar(1.1 + Math.max(n.y, 0) * 1.6);
    light.r += WARM.r * sun * 4;
    light.g += WARM.g * sun * 4;
    light.b += WARM.b * sun * 4;
    base.multiply(light);

    const fog = THREE.MathUtils.clamp(haze + mist * (1 - THREE.MathUtils.smoothstep(y, 0, top * 0.45)), 0, 0.92);
    base.lerp(HAZE, fog * (0.75 + patch * 0.25)).toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.deleteAttribute('normal');
  geometry.deleteAttribute('uv');
  return geometry;
}

/** Malla rectangular deformada por `point(u, v)`. */
function surface(columns, rows, point) {
  const geometry = new THREE.PlaneGeometry(1, 1, columns, rows);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) position.setXYZ(i, ...point(uv.getX(i), uv.getY(i)));
  return geometry;
}

const material = (name) =>
  new THREE.MeshBasicMaterial({ name, vertexColors: true, side: THREE.DoubleSide });
const part = (name, geometry, mat) => Object.assign(new THREE.Mesh(geometry, mat), { name });

const root = new THREE.Group();
root.name = 'paisaje';
const terrain = material('terreno');

// ---------- Cordillera lejana: rodea todo el horizonte ----------
for (const [radius, tall, haze] of [[500, 36, 0.62], [455, 24, 0.42]]) {
  const geometry = surface(720, 18, (u, v) => {
    const a = u * Math.PI * 2;
    const [cx, cz] = [Math.cos(a), Math.sin(a)];
    const skyline = fbm(cx * 5 + radius, cz * 5) * 1.5 + fbm(cx * 19, cz * 19) * 0.45 - 0.35;
    const y = tall * skyline * Math.sin((v * Math.PI) / 2) ** 0.8 * (0.9 + ridged(cx * 40 + v * 3, cz * 40) * 0.16);
    const r = radius - (1 - v) * 42 + (fbm(cx * 30, v * 6) - 0.5) * 12;
    return [cx * r, y - 0.6, cz * r];
  });
  root.add(part(`cordillera-${radius}`, paint(geometry, { top: tall, haze, mist: 0.22 }), terrain));
}

// ---------- Volcanes ----------
const PEAKS = [
  [-290, -330, 30, 105, 0.05, 0.34],
  [-215, -352, 21, 85, 0.2, 0.4],
  [20, -305, 42, 108, 0.14, 0.34],
  [92, -292, 70, 100, 0.07, 0.2],
  [172, -312, 46, 112, 0.2, 0.34],
  [258, -272, 60, 108, 0.12, 0.22],
  [350, -222, 38, 112, 0.08, 0.32],
];
PEAKS.forEach(([px, pz, height, radius, crater, haze], index) => {
  const geometry = surface(200, 56, (u, v) => {
    const a = u * Math.PI * 2;
    const t = 1 - v; // 0 en la cumbre, 1 en la base
    const [cx, cz] = [Math.cos(a), Math.sin(a)];
    const reach = t * radius * (1 + (fbm(cx * 3 + index, cz * 3) - 0.5) * 0.55);
    const slope = Math.max(t - crater, 0) / (1 - crater);
    // Perfil cóncavo y, dentro del borde, el hundimiento del cráter.
    let y = height * (1 - slope) ** 1.9;
    if (t < crater) y -= height * 0.12 * (1 - (t / crater) ** 2);
    const flank = Math.sin(Math.min(t * 1.15, 1) * Math.PI);
    const gullies = (ridged(cx * 9 + index * 7, cz * 9 + t * 1.5) - 0.6) * 0.13 + (ridged(cx * 23, cz * 23 + t * 4) - 0.6) * 0.05;
    y += height * (gullies * flank + (fbm(cx * 12 + t * 14, cz * 12 + index) - 0.5) * 0.09 * (0.3 + flank));
    if (t < crater * 1.2) y += (fbm(cx * 14, cz * 14 + index) - 0.5) * height * 0.07;
    return [px + cx * reach, Math.max(y, 0) - 0.8, pz + cz * reach * 0.55];
  });
  root.add(part(`volcan-${index}`, paint(geometry, { top: height, haze, mist: 0.3 }), terrain));
});

// ---------- Costa ----------
const shore = (x) => -172 + x * x * 0.0006;
/** Altura del suelo según la posición a lo largo de la costa y tierra adentro (0..1). */
const ground = (x, depth) =>
  0.15 + depth ** 1.6 * (6 + fbm(x * 0.03, depth * 3) * 8) + (fbm(x * 0.11, depth * 9) - 0.5) * depth * 3;
const coast = surface(260, 30, (u, v) => {
  const x = -85 + u * 450;
  const ends = Math.min(Math.min(u, 1 - u) * 9, 1);
  const wobble = (fbm(x * 0.06, 3) - 0.5) * 9 * (1 - v);
  return [x, (v === 0 ? -0.5 : ground(x, v)) * ends, shore(x) - v * 78 + wobble + 3];
});
root.add(part('costa', paint(coast, { top: 22, haze: 0.2, mist: 0.12 }), terrain));

// ---------- Ciudad ----------
const walls = { positions: [], colors: [] };
const lights = { positions: [], colors: [] };
const quad = (bin, a, b, c, d, tone) => {
  for (const p of [a, b, c, a, c, d]) {
    bin.positions.push(...p);
    bin.colors.push(tone.r, tone.g, tone.b);
  }
};
const GLOW = [
  color(0xffb867).multiplyScalar(1.5),
  color(0xffd9a6).multiplyScalar(1.15),
  color(0xff9a3c).multiplyScalar(1.4),
  color(0xdfe8f5).multiplyScalar(0.8),
];
const FACADE = [color(0x241b1c), color(0x2d2321), color(0x1d1a20), color(0x33261f)];

function building(x, y, z, w, h, d, lit) {
  const [x0, x1, y1, z0, z1] = [x - w / 2, x + w / 2, y + h, z - d / 2, z + d / 2];
  const tone = FACADE[Math.floor(random() * FACADE.length)];
  const shade = (k) => tone.clone().multiplyScalar(k).lerp(HAZE, 0.14);
  quad(walls, [x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], shade(1)); // frente
  quad(walls, [x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], shade(2.1)); // costado al sol
  quad(walls, [x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], shade(0.7));
  quad(walls, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], shade(1.7)); // azotea
  const columns = Math.max(Math.floor(w / 0.55), 1);
  const rows = Math.max(Math.floor(h / 0.7), 1);
  const bright = GLOW[Math.floor(random() * random() * GLOW.length)];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      if (random() > lit) continue;
      const wx = x0 + (column + 0.5) * (w / columns);
      const wy = y + (row + 0.5) * (h / rows);
      const light = bright.clone().multiplyScalar(0.55 + random() * 0.7);
      quad(lights, [wx - 0.13, wy - 0.15, z1 + 0.03], [wx + 0.13, wy - 0.15, z1 + 0.03],
        [wx + 0.13, wy + 0.15, z1 + 0.03], [wx - 0.13, wy + 0.15, z1 + 0.03], light);
    }
  }
}

// Casas bajas por toda la costa y un centro con torres.
for (let i = 0; i < 1500; i++) {
  const x = -45 + random() * 350;
  const depth = 0.04 + random() ** 1.3 * 0.9;
  building(x, ground(x, depth) - 0.6, shore(x) - depth * 78 + 3, 0.9 + random() * 2.2, 1.1 + random() * random() * 2.6,
    1 + random() * 1.5, 0.24);
}
for (let i = 0; i < 150; i++) {
  const x = 92 + (random() + random() + random() - 1.5) * 62;
  const depth = 0.08 + random() * 0.45;
  const downtown = Math.max(1 - Math.abs(x - 92) / 70, 0.1);
  const height = 3.5 + random() ** 2 * 17 * downtown;
  building(x, ground(x, depth) - 0.6, shore(x) - depth * 78 + 3, 1.4 + random() * 1.8, height, 1.6 + random(), 0.34);
  if (height > 12) building(x, ground(x, depth) - 0.6 + height, shore(x) - depth * 78 + 3, 0.25, 1.6, 0.25, 0);
}

for (const [name, bin] of [['edificios', walls], ['ventanas', lights]]) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(bin.positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(bin.colors, 3));
  root.add(part(name, mergeVertices(geometry), material(name)));
}

const glb = await new GLTFExporter().parseAsync(root, { binary: true });
writeFileSync(new URL('../public/models/paisaje.glb', import.meta.url), Buffer.from(glb));
console.log(`paisaje.glb  ${(glb.byteLength / 1024).toFixed(0)} KB`);
