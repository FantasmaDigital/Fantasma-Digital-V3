/** El interior: un portal en la última plataforma y el túnel que baja hasta el núcleo. */
import * as THREE from 'three';
import { canvasTexture, dotTexture, glow, mesh, ring } from './kit';
import { LAYER_ACCENTS, LAYER_HEIGHTS, PALETTE } from './palette';

export const TUNNEL_TOP = LAYER_HEIGHTS[3] + 0.25;
export const TUNNEL_DEPTH = 80;

export interface Core {
  portal: THREE.Group;
  tunnel: THREE.Group;
  /** Sustituye la esfera de reserva por el modelo del núcleo. */
  setHeart(model: THREE.Object3D): void;
  /** `open` abre el portal de 0 a 1. */
  update(time: number, open: number): void;
}

function walls() {
  const uniforms = { time: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float time;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        float depth = 1.0 - vUv.y;
        // De verde a ámbar: se repasan los colores de las cuatro capas.
        vec3 green = vec3(0.96, 0.55, 0.10), cyan = vec3(0.55, 0.62, 0.72);
        vec3 coral = vec3(1.0, 0.72, 0.42), amber = vec3(0.96, 0.47, 0.01);
        vec3 accent = mix(green, cyan, smoothstep(0.15, 0.40, depth));
        accent = mix(accent, coral, smoothstep(0.40, 0.65, depth));
        accent = mix(accent, amber, smoothstep(0.65, 0.90, depth));

        vec2 grid = vec2(vUv.x * 36.0, vUv.y * 90.0);
        vec2 line = smoothstep(vec2(0.94), vec2(1.0), fract(grid));
        float cell = hash(floor(grid));
        float flicker = step(0.86, hash(floor(grid) + floor(time * 3.0 + cell * 9.0)));
        float column = floor(vUv.x * 36.0);
        float stream = pow(fract(vUv.y * 3.0 + time * (0.25 + hash(vec2(column)) * 0.6) + hash(vec2(column, 3.0))), 14.0);

        vec3 color = vec3(0.002, 0.004, 0.008);
        color += accent * (max(line.x, line.y) * 0.14 + flicker * 0.09 + stream * step(0.55, hash(vec2(column, 7.0))) * 1.3);
        gl_FragColor = vec4(color, 1.0);
      }`,
  });
  const geometry = new THREE.CylinderGeometry(3.6, 3.6, TUNNEL_DEPTH, 72, 1, true);
  return { object: mesh(geometry, material, [0, TUNNEL_TOP - TUNNEL_DEPTH / 2, 0]), uniforms };
}

function words(label: string, accent: number): THREE.Mesh {
  const texture = canvasTexture(2048, 96, (context) => {
    context.font = "900 64px 'Big Shoulders Display', 'Arial Narrow', sans-serif";
    context.textBaseline = 'middle';
    context.textAlign = 'center';
    context.fillStyle = `#${accent.toString(16).padStart(6, '0')}`;
    for (let i = 0; i < 4; i++) context.fillText(label, 256 + i * 512, 50);
  });
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.BackSide });
  material.color.setScalar(1.6);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 0.9, 96, 1, true), material);
  band.scale.x = -1;
  return band;
}

export function createCore(): Core {
  const portal = new THREE.Group();
  portal.position.y = LAYER_HEIGHTS[3];
  const mouth = mesh(new THREE.CircleGeometry(1.1, 48), glow(PALETTE.amber, 1.6, 0.55), [0, 0.05, 0]);
  mouth.rotation.x = -Math.PI / 2;
  const rims = [1.2, 1.55, 1.9].map((radius, i) => ring(radius, 0.04, glow(PALETTE.amber, 3), 0.12 + i * 0.16));
  portal.add(mouth, ...rims);

  const tunnel = new THREE.Group();
  const shell = walls();
  tunnel.add(shell.object);

  const accents = [...LAYER_ACCENTS].reverse();
  const hoops = Array.from({ length: 18 }, (_, i) => {
    const accent = accents[Math.min(Math.floor(i / 4.5), 3)]!;
    const hoop = ring(3.05 - (i % 2) * 0.35, 0.035, glow(accent, 2.6), TUNNEL_TOP - 3 - i * 4);
    hoop.add(mesh(new THREE.BoxGeometry(0.5, 0.16, 0.16), glow(accent, 4), [3.05 - (i % 2) * 0.35, 0, 0]));
    tunnel.add(hoop);
    return hoop;
  });

  const labels = ['SEGURIDAD · NUBE', 'DATOS · APIS', 'IA · AUTOMATIZACIÓN', 'WEB · MÓVIL'].map((label, i) => {
    const band = words(label, accents[i]!);
    band.position.y = TUNNEL_TOP - 13 - i * 14;
    tunnel.add(band);
    return band;
  });

  // Chispas que suben y dan sensación de velocidad
  const count = 500;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.8 + Math.random() * 2.4;
    positions.set([Math.cos(angle) * radius, Math.random() * TUNNEL_DEPTH, Math.sin(angle) * radius], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    map: dotTexture(), size: 0.16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const sparks = [0, 1].map((i) => {
    const cloud = new THREE.Points(geometry, material);
    cloud.userData.offset = i * TUNNEL_DEPTH;
    cloud.frustumCulled = false;
    tunnel.add(cloud);
    return cloud;
  });

  const heart = new THREE.Group();
  heart.position.y = TUNNEL_TOP - TUNNEL_DEPTH + 6;
  const placeholder = mesh(new THREE.SphereGeometry(1, 64, 48), glow(PALETTE.amber, 2.2));
  heart.add(placeholder);
  tunnel.add(heart);

  return {
    portal,
    tunnel,
    setHeart(model) {
      placeholder.visible = false;
      heart.add(model);
    },
    update(time, open) {
      portal.visible = open > 0.01;
      portal.scale.set(open, 1, open);
      rims.forEach((rim, i) => (rim.position.y = 0.12 + i * 0.16 + Math.sin(time * 3 - i) * 0.08));

      shell.uniforms.time.value = time;
      hoops.forEach((hoop, i) => (hoop.rotation.z = time * (i % 2 ? 0.5 : -0.35) + i));
      labels.forEach((band, i) => (band.rotation.y = time * (i % 2 ? 0.2 : -0.2)));
      sparks.forEach((cloud) => {
        cloud.position.y = TUNNEL_TOP - TUNNEL_DEPTH * 2 + ((time * 6 + cloud.userData.offset) % (TUNNEL_DEPTH * 2));
      });
      heart.scale.setScalar(1 + Math.sin(time * 3) * 0.06);
    },
  };
}
