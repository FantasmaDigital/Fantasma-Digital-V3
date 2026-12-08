/** Piezas compartidas para construir las estructuras. */
import * as THREE from 'three';

export interface Animated {
  group: THREE.Group;
  update(time: number, delta: number): void;
}

let panels: { color: THREE.Texture; relief: THREE.Texture } | undefined;

/** Chapa con juntas, remaches y manchas, dibujada una sola vez y compartida. */
function panelTextures() {
  if (panels) return panels;
  const color = canvasTexture(512, 512, (context) => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    context.fillStyle = '#d8d6d2';
    context.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      const tone = Math.floor(120 + random() * 135);
      context.fillStyle = `rgba(${tone},${tone - 4},${tone - 10},0.22)`;
      context.fillRect(random() * 512, random() * 512, 1 + random() * 14, 1 + random() * 5);
    }
    // Escurrimientos de óxido y sal.
    for (let i = 0; i < 70; i++) {
      context.fillStyle = 'rgba(92,70,52,0.16)';
      context.fillRect(random() * 512, random() * 512, 1 + random() * 2, 20 + random() * 90);
    }
    context.fillStyle = '#6c6a67';
    for (let x = 0; x < 512; x += 128) context.fillRect(x, 0, 3, 512);
    for (let y = 0; y < 512; y += 128) context.fillRect(0, y, 512, 3);
    for (let x = 12; x < 512; x += 26) {
      for (let y = 12; y < 512; y += 128) context.fillRect(x, y, 4, 4);
    }
  });
  const relief = color.clone();
  relief.colorSpace = THREE.NoColorSpace;
  for (const texture of [color, relief]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 1);
  }
  return (panels = { color, relief });
}

export const metal = (color = 0x45464a, roughness = 0.38) => {
  const { color: map, relief } = panelTextures();
  return new THREE.MeshStandardMaterial({
    color,
    map,
    bumpMap: relief,
    bumpScale: 0.6,
    roughnessMap: relief,
    roughness: Math.min(roughness * 1.5, 1),
    metalness: 0.72,
  });
};

/** Luz propia. `power` > 1 hace que el resplandor la recoja. */
export function glow(color: number, power = 2.2, opacity = 1): THREE.MeshBasicMaterial {
  const material = new THREE.MeshBasicMaterial({ transparent: opacity < 1, opacity, side: THREE.DoubleSide });
  material.color.set(color).multiplyScalar(power * 0.46);
  return material;
}

export function outline(geometry: THREE.BufferGeometry, color: number, opacity = 0.8): THREE.LineSegments {
  return new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: opacity * 0.45 }),
  );
}

export function mesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: [number, number, number] = [0, 0, 0],
): THREE.Mesh {
  const result = new THREE.Mesh(geometry, material);
  result.position.set(...position);
  return result;
}

/** Anillo horizontal. */
export function ring(radius: number, tube: number, material: THREE.Material, y = 0): THREE.Mesh {
  const result = mesh(new THREE.TorusGeometry(radius, tube, 12, 128), material, [0, y, 0]);
  result.rotation.x = Math.PI / 2;
  return result;
}

/** Copias de una pieza repartidas en círculo. */
export function around(
  count: number,
  radius: number,
  y: number,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
): THREE.InstancedMesh {
  const instances = new THREE.InstancedMesh(geometry, material, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    dummy.rotation.y = -angle;
    dummy.updateMatrix();
    instances.setMatrixAt(i, dummy.matrix);
  }
  return instances;
}

/** Cable colgante entre dos puntos. */
export function cable(from: THREE.Vector3, to: THREE.Vector3, sag: number, radius = 0.06): THREE.Mesh {
  const middle = from.clone().lerp(to, 0.5);
  middle.y -= sag;
  const curve = new THREE.QuadraticBezierCurve3(from, middle, to);
  return mesh(new THREE.TubeGeometry(curve, 40, radius, 6), metal(0x090a10, 0.7));
}

export function canvasTexture(
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Punto de luz redondo y difuso. */
export const dotTexture = () =>
  canvasTexture(64, 64, (context) => {
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.35, 'rgba(255,255,255,0.7)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  });
