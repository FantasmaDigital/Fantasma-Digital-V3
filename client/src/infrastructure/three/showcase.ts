/** Plataformas de proyectos: islas flotantes con un teléfono o un portátil gigante. */
import * as THREE from 'three';
import type { SceneProject } from '../../application/scene';
import { around, cable, canvasTexture, glow, mesh, metal, ring, type Animated } from './kit';
import { loadModel } from './models';
import { PALETTE } from './palette';

const RADIUS = 24;
const SCREEN_HEIGHT = 5.4;
export const SCREEN_Y = 4.6;

/** Posición angular y color de cada isla, repartidas por el frente de la torre. */
const SPOTS = [
  { angle: 2.3, accent: PALETTE.amber },
  { angle: 1.2, accent: PALETTE.amber },
  { angle: 0.1, accent: PALETTE.amber },
] as const;

const spot = (index: number) => SPOTS[index % SPOTS.length]!;

/** Centro de la pantalla, dirección hacia fuera y derecha de quien la mira de frente. */
export function screenFrame(index: number) {
  const { angle } = spot(index);
  const out = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
  return {
    centre: out.clone().multiplyScalar(RADIUS).setY(SCREEN_Y),
    out,
    right: new THREE.Vector3(out.z, 0, -out.x),
  };
}

/** Equipos de `tools/build-models.mjs`: medidas de la pantalla y posición del rótulo. */
const DEVICES = {
  phone: { model: 'telefono.glb', width: 2.74, height: 5.74, radius: 0.34, titleZ: 2.4 },
  browser: { model: 'laptop.glb', width: 8.8, height: 4.6, radius: 0.06, titleZ: 4.3 },
} as const;

/** Rectángulo redondeado cuya textura se recorta a las esquinas indicadas de la imagen. */
function screenGeometry(
  { width, height, radius }: { width: number; height: number; radius: number },
  corners: SceneProject['display']['screen'] = [[0, 0], [1, 0], [1, 1], [0, 1]],
): THREE.ShapeGeometry {
  const [x, y] = [width / 2, height / 2];
  const shape = new THREE.Shape()
    .moveTo(-x + radius, -y)
    .lineTo(x - radius, -y)
    .absarc(x - radius, -y + radius, radius, -Math.PI / 2, 0, false)
    .lineTo(x, y - radius)
    .absarc(x - radius, y - radius, radius, 0, Math.PI / 2, false)
    .lineTo(-x + radius, y)
    .absarc(-x + radius, y - radius, radius, Math.PI / 2, Math.PI, false)
    .lineTo(-x, -y + radius)
    .absarc(-x + radius, -y + radius, radius, Math.PI, Math.PI * 1.5, false);
  const geometry = new THREE.ShapeGeometry(shape, 10);
  const { position, uv } = geometry.attributes;
  const [tl, tr, br, bl] = corners.map(([u, v]) => new THREE.Vector2(u, v)) as THREE.Vector2[];
  const top = new THREE.Vector2();
  const bottom = new THREE.Vector2();
  for (let i = 0; i < position!.count; i++) {
    const across = position!.getX(i) / width + 0.5;
    top.lerpVectors(tl!, tr!, across);
    bottom.lerpVectors(bl!, br!, across);
    top.lerp(bottom, 0.5 - position!.getY(i) / height);
    uv!.setXY(i, top.x, 1 - top.y);
  }
  return geometry;
}

/** Ventana de navegador con la captura del sitio debajo de la barra. */
function browserWindow(image: HTMLImageElement, name: string): THREE.CanvasTexture {
  const width = 1400;
  const height = Math.round((width * DEVICES.browser.height) / DEVICES.browser.width);
  const shown = (image.height * width) / image.width;
  const bar = Math.max(height - shown, 52);
  return canvasTexture(width, height, (context) => {
    context.drawImage(image, 0, bar, width, shown);
    context.fillStyle = '#1d1e22';
    context.fillRect(0, 0, width, bar);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((color, i) => {
      context.fillStyle = color;
      context.beginPath();
      context.arc(30 + i * 28, bar / 2, 8, 0, Math.PI * 2);
      context.fill();
    });
    context.fillStyle = '#2f3137';
    context.beginPath();
    context.roundRect(width / 2 - 260, bar / 2 - 18, 520, 36, 10);
    context.fill();
    context.fillStyle = '#d5dbe2';
    context.font = '500 21px Inter, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(name, width / 2, bar / 2 + 1, 490);
  });
}

const title = (text: string, accent: number) =>
  canvasTexture(1024, 128, (context) => {
    context.fillStyle = '#070910';
    context.fillRect(0, 0, 1024, 128);
    context.fillStyle = `#${accent.toString(16).padStart(6, '0')}`;
    context.font = '900 68px "Big Shoulders Display", sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text.toUpperCase(), 512, 70, 960);
  });

const chip = (text: string, accent: number) => {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      fog: false,
      map: canvasTexture(512, 128, (context) => {
        context.fillStyle = 'rgba(7,9,16,0.85)';
        context.fillRect(0, 0, 512, 128);
        context.strokeStyle = context.fillStyle = `#${accent.toString(16).padStart(6, '0')}`;
        context.lineWidth = 4;
        context.strokeRect(2, 2, 508, 124);
        context.font = '700 56px "Big Shoulders Display", sans-serif';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(text.toUpperCase(), 256, 68, 470);
      }),
    }),
  );
  sprite.scale.set(2.4, 0.6, 1);
  return sprite;
};

/** `featured` añade a esa isla las tecnologías en órbita sobre la pantalla. */
export function createShowcase(
  projects: readonly SceneProject[],
  featured?: number,
): Animated & { screens: THREE.Mesh[] } {
  const group = new THREE.Group();
  const loader = new THREE.TextureLoader();
  const screens: THREE.Mesh[] = [];

  const islands = projects.map((project, i) => {
    const { angle, accent } = spot(i);
    const { centre, out } = screenFrame(i);
    const island = new THREE.Group();
    island.position.set(centre.x, 0, centre.z);
    // El frente de la isla (+z local) mira hacia fuera de la torre.
    island.rotation.y = Math.PI / 2 - angle;

    island.add(mesh(new THREE.CylinderGeometry(5.8, 4.8, 1, 56), metal(), [0, 0.2, 0]));
    island.add(ring(5.82, 0.07, glow(accent, 2.8), 0.72), ring(6.1, 0.28, metal(0x141415, 0.85), 0.1));
    island.add(around(44, 5.4, 1, new THREE.CylinderGeometry(0.025, 0.025, 0.6, 5), metal()));
    island.add(around(10, 5.4, 1.4, new THREE.SphereGeometry(0.09, 8, 8), glow(accent, 4)));

    const device = DEVICES[project.display.device];
    loadModel(device.model)
      .then(({ model }) => {
        model.position.y = SCREEN_Y;
        island.add(model);
      })
      .catch((error: unknown) => console.warn(`No se pudo cargar ${device.model}`, error));
    if (project.display.device === 'browser') {
      for (const x of [-3.6, 3.6]) {
        island.add(mesh(new THREE.BoxGeometry(0.28, 1.4, 0.28), metal(), [x, 1.3, 1]));
      }
    }

    const material = new THREE.MeshBasicMaterial({ color: 0x11141f, fog: false, toneMapped: false });
    loader.load(project.image, (loaded) => {
      const texture =
        project.display.device === 'browser'
          ? browserWindow(loaded.image as HTMLImageElement, project.title)
          : loaded;
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      material.map = texture;
      material.color.setScalar(0.92);
      material.needsUpdate = true;
    });
    const screen = mesh(screenGeometry(device, project.display.screen), material, [0, SCREEN_Y, 0.02]);
    screens.push(screen);
    island.add(screen);

    island.add(
      mesh(
        new THREE.PlaneGeometry(6.4, 0.8),
        new THREE.MeshBasicMaterial({ map: title(project.title, accent), fog: false }),
        [0, 1.2, device.titleZ],
      ),
    );
    group.add(island);

    const orbit = new THREE.Group();
    orbit.position.y = SCREEN_Y + SCREEN_HEIGHT / 2 + 1.4;
    if (i === featured) {
      project.tags.forEach((tag, t) => {
        const a = (t / project.tags.length) * Math.PI * 2;
        const sprite = chip(tag, accent);
        sprite.position.set(Math.cos(a) * 5.6, Math.sin(a * 2) * 0.35, Math.sin(a) * 5.6);
        orbit.add(sprite);
      });
      orbit.add(ring(5.6, 0.015, glow(accent, 2)));
      island.add(orbit);
    }

    const from = out.clone().multiplyScalar(RADIUS - 5).setY(0.5);
    const to = out.clone().multiplyScalar(4.6).setY(1.8);
    group.add(cable(from, to, 2.1, 0.12));
    const curve = new THREE.QuadraticBezierCurve3(from, from.clone().lerp(to, 0.5).setY(-0.95), to);
    const packet = mesh(new THREE.SphereGeometry(0.22, 8, 8), glow(accent, 5));
    group.add(packet);

    return { island, orbit, packet, curve, phase: i * 2.1 };
  });

  return {
    group,
    screens,
    update(time) {
      for (const { island, orbit, packet, curve, phase } of islands) {
        orbit.rotation.y = time * 0.22;
        island.position.y = Math.sin(time * 0.8 + phase) * 0.12;
        curve.getPoint((time * 0.2 + phase) % 1, packet.position);
      }
    },
  };
}
