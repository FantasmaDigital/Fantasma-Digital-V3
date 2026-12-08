/** Cielo que pasa del atardecer a la noche conforme se desciende por la torre. */
import * as THREE from 'three';
import { SUN_DIRECTION } from './palette';

export interface Sky {
  mesh: THREE.Mesh;
  update(time: number, night: number): void;
}

export function createSky(): Sky {
  const uniforms = { time: { value: 0 }, night: { value: 0 }, sunDirection: { value: SUN_DIRECTION } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDirection;
      void main() {
        vDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float time, night;
      uniform vec3 sunDirection;
      varying vec3 vDirection;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float value = 0.0, amplitude = 0.5;
        for (int i = 0; i < 5; i++) { value += noise(p) * amplitude; p *= 2.1; amplitude *= 0.5; }
        return value;
      }

      void main() {
        vec3 direction = normalize(vDirection);
        float h = clamp(direction.y, 0.0, 1.0);
        vec3 horizon = mix(vec3(0.98, 0.58, 0.24), vec3(0.30, 0.15, 0.20), night);
        vec3 middle  = mix(vec3(0.52, 0.30, 0.30), vec3(0.08, 0.09, 0.19), night);
        vec3 zenith  = mix(vec3(0.09, 0.13, 0.25), vec3(0.010, 0.018, 0.050), night);
        vec3 color = mix(horizon, middle, smoothstep(0.0, 0.14, h));
        color = mix(color, zenith, smoothstep(0.10, 0.52, h));

        float sun = max(dot(direction, sunDirection), 0.0);
        float day = 1.0 - night;
        color += vec3(1.0, 0.60, 0.22) * (pow(sun, 12.0) * 0.12 + pow(sun, 140.0) * 0.17) * day;

        // Nubes alargadas que derivan lentamente.
        vec2 plane = direction.xz / (direction.y + 0.12);
        float cloud = smoothstep(0.50, 0.86, fbm(vec2(plane.x * 0.55 + time * 0.008, plane.y * 2.4)));
        cloud *= smoothstep(0.015, 0.08, h) * (1.0 - smoothstep(0.22, 0.48, h));
        vec3 lit = mix(vec3(0.32, 0.17, 0.20), vec3(1.0, 0.55, 0.28), pow(sun, 3.0));
        color = mix(color, mix(lit, vec3(0.05, 0.05, 0.10), night), cloud * 0.75);

        float disc = smoothstep(0.99930, 0.99958, sun) * day;
        color = mix(color, vec3(1.0, 0.86, 0.60), disc * 0.85);

        vec2 cell = floor(direction.xy * 380.0 + direction.z * 91.0);
        float star = step(0.9972, hash(cell)) * (0.6 + 0.4 * sin(time * 2.0 + hash(cell.yx) * 40.0));
        color += star * smoothstep(0.12, 0.4, h) * (0.25 + night * 0.9) * (1.0 - cloud);

        // Los colores están pensados en sRGB; el compositor trabaja en lineal.
        color = pow(max(color, 0.0), vec3(2.2)) * (1.0 + disc * 0.25);
        gl_FragColor = vec4(color, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), material);
  mesh.renderOrder = -1;
  return {
    mesh,
    update(time, night) {
      uniforms.time.value = time;
      uniforms.night.value = night;
    },
  };
}
