/** La torre: interfaz, inteligencia, datos e infraestructura. */
import * as THREE from 'three';
import { around, canvasTexture, glow, mesh, metal, outline, ring, type Animated } from './kit';
import { LAYER_ACCENTS, LAYER_HEIGHTS, LAYER_NAMES } from './palette';
import { createPlatform } from './platform';

const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

/** Pantallas holográficas con maquetas de interfaz distintas. */
function screenTexture(accent: number, variant: number): THREE.CanvasTexture {
  return canvasTexture(384, 256, (c) => {
    const color = hex(accent);
    c.fillStyle = 'rgba(8,10,18,0.82)';
    c.fillRect(0, 0, 384, 256);
    c.strokeStyle = c.fillStyle = color;
    c.lineWidth = 3;
    c.strokeRect(2, 2, 380, 252);
    c.fillRect(2, 2, 380, 26);
    c.globalAlpha = 0.85;
    if (variant === 0) {
      for (let i = 0; i < 9; i++) c.fillRect(30 + i * 38, 220 - (30 + ((i * 67) % 110)), 22, 30 + ((i * 67) % 110));
      c.fillRect(30, 52, 150, 16);
    } else if (variant === 1) {
      for (let row = 0; row < 2; row++)
        for (let col = 0; col < 3; col++) {
          c.globalAlpha = 0.25;
          c.fillRect(24 + col * 116, 46 + row * 100, 100, 62);
          c.globalAlpha = 0.9;
          c.fillRect(24 + col * 116, 116 + row * 100, 66, 8);
        }
    } else {
      for (let i = 0; i < 7; i++) c.fillRect(28, 50 + i * 24, 90 + ((i * 113) % 230), 9);
      c.beginPath();
      c.arc(330, 200, 30, 0, Math.PI * 1.5);
      c.stroke();
    }
  });
}

function interfaceContent(accent: number): Animated {
  const group = new THREE.Group();
  const screens = new THREE.Group();
  const textures = [0, 1, 2].map((variant) => screenTexture(accent, variant));

  for (let i = 0; i < 6; i++) {
    const phone = i % 3 === 2;
    const [width, height] = phone ? [0.85, 1.6] : [2.1, 1.4];
    const material = new THREE.MeshBasicMaterial({ map: textures[i % 3]!, transparent: true, side: THREE.DoubleSide });
    material.color.setScalar(1.35);
    const screen = mesh(new THREE.PlaneGeometry(width, height), material);
    const a = (i / 6) * Math.PI * 2;
    screen.position.set(Math.cos(a) * 3, 1.7 + (i % 2) * 0.7, Math.sin(a) * 3);
    screen.lookAt(Math.cos(a) * 9, screen.position.y, Math.sin(a) * 9);
    screens.add(screen);
  }

  const core = mesh(new THREE.TorusKnotGeometry(0.55, 0.14, 120, 12), glow(accent, 1.8), [0, 2.1, 0]);
  group.add(screens, core);
  group.add(mesh(new THREE.CylinderGeometry(0.5, 0.85, 0.7, 24), metal(), [0, 0.35, 0]));
  group.add(mesh(new THREE.CylinderGeometry(0.9, 0.35, 1.7, 32, 1, true), glow(accent, 1, 0.12), [0, 1.55, 0]));

  return {
    group,
    update(time) {
      screens.rotation.y = time * 0.18;
      screens.children.forEach((screen, i) => (screen.position.y = 1.7 + (i % 2) * 0.7 + Math.sin(time + i) * 0.16));
      core.rotation.set(time * 0.5, time * 0.7, 0);
    },
  };
}

/** Esfera de cristal con red neuronal y aros de giroscopio. */
function intelligenceContent(accent: number): Animated {
  const group = new THREE.Group();
  const centre = new THREE.Group();
  centre.position.y = 2.9;

  centre.add(
    mesh(
      new THREE.SphereGeometry(1.85, 48, 32),
      new THREE.MeshStandardMaterial({
        color: 0xc9d1d9, metalness: 1, roughness: 0.08, transparent: true, opacity: 0.14, depthWrite: false,
      }),
    ),
  );
  const network = new THREE.Group();
  const source = new THREE.IcosahedronGeometry(1.45, 1);
  network.add(outline(source, accent, 0.55));
  const node = new THREE.SphereGeometry(0.06, 8, 8);
  const nodes = glow(accent, 3.5);
  const seen = new Set<string>();
  const position = source.attributes.position!;
  for (let i = 0; i < position.count; i++) {
    const point = new THREE.Vector3().fromBufferAttribute(position, i);
    const key = point.toArray().map((n) => n.toFixed(2)).join();
    if (seen.has(key)) continue;
    seen.add(key);
    network.add(mesh(node, nodes, point.toArray()));
  }
  const brain = mesh(new THREE.IcosahedronGeometry(0.55, 0), glow(accent, 2.4));
  centre.add(network, brain);

  const brass = new THREE.MeshStandardMaterial({ color: 0xd9a04e, metalness: 1, roughness: 0.25 });
  const gimbals = [2.15, 2.45, 2.75].map((radius) => {
    const gimbal = mesh(new THREE.TorusGeometry(radius, 0.07, 10, 128), brass);
    gimbal.add(mesh(new THREE.SphereGeometry(0.14, 12, 12), glow(accent, 4), [radius, 0, 0]));
    centre.add(gimbal);
    return gimbal;
  });

  const claw = new THREE.TorusGeometry(2.2, 0.11, 8, 32, Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (i / 3) * Math.PI * 2;
    const curve = mesh(claw, metal(), [0, 2.35, 0]);
    curve.rotation.z = Math.PI;
    arm.add(curve);
    group.add(arm);
  }
  group.add(centre);

  return {
    group,
    update(time) {
      network.rotation.set(time * 0.12, time * 0.21, 0);
      brain.rotation.set(-time * 0.5, time * 0.4, 0);
      brain.scale.setScalar(1 + Math.sin(time * 2.6) * 0.16);
      gimbals[0]!.rotation.set(time * 0.55, time * 0.2, 0);
      gimbals[1]!.rotation.set(1.2, time * 0.4, time * 0.25);
      gimbals[2]!.rotation.set(Math.PI / 2 + Math.sin(time * 0.3) * 0.4, time * -0.18, time * 0.3);
    },
  };
}

/** Silos de datos, tuberías y registros en flujo. */
function dataContent(accent: number): Animated {
  const group = new THREE.Group();
  const steel = metal();
  const bands: THREE.Mesh[] = [];

  const silo = (x: number, z: number, radius: number, floors: number) => {
    for (let i = 0; i < floors; i++) {
      group.add(mesh(new THREE.CylinderGeometry(radius, radius, 0.55, 40), steel, [x, 0.4 + i * 0.72, z]));
      const band = ring(radius * 1.02, 0.028, glow(accent, 2.6), 0);
      band.position.set(x, 0.72 + i * 0.72, z);
      group.add(band);
      bands.push(band);
      const lights = around(18, radius + 0.01, 0, new THREE.BoxGeometry(0.02, 0.07, 0.07), glow(accent, 2));
      lights.position.set(x, 0.4 + i * 0.72, z);
      group.add(lights);
    }
  };
  silo(0, 0, 1.35, 5);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.6;
    const [x, z] = [Math.cos(a) * 2.75, Math.sin(a) * 2.75];
    silo(x, z, 0.55, 2 + (i % 2));
    const pipe = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x, 1.4, z),
      new THREE.Vector3(x * 0.6, 3.2, z * 0.6),
      new THREE.Vector3(0, 3.7, 0),
    );
    group.add(mesh(new THREE.TubeGeometry(pipe, 32, 0.06, 8), steel));
  }

  const records = new THREE.InstancedMesh(new THREE.BoxGeometry(0.17, 0.17, 0.17), glow(accent, 2.4), 120);
  records.frustumCulled = false;
  group.add(records);
  const dummy = new THREE.Object3D();

  return {
    group,
    update(time) {
      for (let i = 0; i < records.count; i++) {
        const t = (i / records.count + time * 0.07) % 1;
        const a = t * Math.PI * 6 + (i % 3) * 2.1;
        const radius = 3.4 - t * 2.1;
        dummy.position.set(Math.cos(a) * radius, 0.3 + t * 4.4, Math.sin(a) * radius);
        dummy.rotation.set(time + i, time * 1.3 + i, 0);
        dummy.scale.setScalar(Math.sin(t * Math.PI));
        dummy.updateMatrix();
        records.setMatrixAt(i, dummy.matrix);
      }
      records.instanceMatrix.needsUpdate = true;
      bands.forEach((band, i) => (band.visible = Math.sin(time * 3 - i * 0.7) > -0.75));
    },
  };
}

/** Servidores, radar de vigilancia y cúpula de protección. */
function infrastructureContent(accent: number): Animated {
  const group = new THREE.Group();
  const spire = new THREE.Group();
  spire.name = 'spire';
  group.add(spire);
  const rack = new THREE.BoxGeometry(0.85, 2.1, 0.7);
  const led = new THREE.BoxGeometry(0.09, 0.045, 0.02);
  const lit = glow(accent, 3);
  const warm = glow(0xfab61e, 3);
  const leds: THREE.Mesh[] = [];

  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const unit = new THREE.Group();
    unit.add(mesh(rack, metal(0x35363a)), outline(rack, accent, 0.3));
    for (let row = 0; row < 8; row++)
      for (let col = 0; col < 4; col++) {
        const light = mesh(led, col === 3 ? warm : lit, [-0.27 + col * 0.18, 0.8 - row * 0.23, 0.36]);
        unit.add(light);
        leds.push(light);
      }
    unit.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 16), metal(), [0, 1.12, 0]));
    unit.position.set(Math.cos(a) * 3, 1.07, Math.sin(a) * 3);
    unit.rotation.y = -a + Math.PI / 2;
    group.add(unit);
  }

  spire.add(mesh(new THREE.CylinderGeometry(0.28, 0.55, 3.2, 16), metal(), [0, 1.6, 0]));
  const radar = new THREE.Group();
  radar.position.y = 3.4;
  const dish = mesh(new THREE.SphereGeometry(0.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 3), metal(0x8a8b8e, 0.35));
  (dish.material as THREE.Material).side = THREE.DoubleSide;
  dish.rotation.x = -Math.PI / 2;
  const beam = mesh(new THREE.ConeGeometry(1.1, 5, 32, 1, true), glow(accent, 0.8, 0.045), [0, 0, 2.5]);
  beam.rotation.x = -Math.PI / 2;
  radar.add(dish, beam);

  const dome = outline(new THREE.IcosahedronGeometry(4.7, 3), accent, 0.11);
  dome.position.y = 0.4;
  const scan = ring(4.7, 0.025, glow(accent, 2.5), 0);
  spire.add(radar);
  group.add(dome, scan);

  return {
    group,
    update(time) {
      radar.rotation.y = time * 0.7;
      dome.rotation.y = time * 0.07;
      const height = (Math.sin(time * 0.8) + 1) * 2;
      scan.position.y = 0.4 + height;
      scan.scale.setScalar(Math.sqrt(Math.max(1 - (height / 4.7) ** 2, 0.05)));
      leds.forEach((light, i) => (light.visible = Math.sin(time * 4 + i * 12.9) > -0.55));
    },
  };
}

const BUILDERS = [interfaceContent, intelligenceContent, dataContent, infrastructureContent];

export function createTower(labels: readonly string[]): Animated {
  const group = new THREE.Group();
  const parts: Animated[] = [];

  BUILDERS.forEach((build, index) => {
    const accent = LAYER_ACCENTS[index]!;
    const base = createPlatform(labels[index] ?? '', accent);
    const content = build(accent);
    const light = new THREE.PointLight(accent, 34, 17, 1.6);
    light.position.y = 3.4;
    const layer = new THREE.Group();
    // Nombres que usa la carga de modelos para sustituir piezas.
    layer.name = LAYER_NAMES[index]!;
    base.group.name = 'base';
    content.group.name = 'content';
    layer.position.y = LAYER_HEIGHTS[index]!;
    layer.add(base.group, content.group, light);
    group.add(layer);
    parts.push(base, content);
  });

  return { group, update: (time, delta) => parts.forEach((part) => part.update(time, delta)) };
}
