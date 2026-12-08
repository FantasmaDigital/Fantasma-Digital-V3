/** Mar con reflejo real de la torre, la ciudad y el cielo. */
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { SUN_DIRECTION } from './palette';

export interface Water {
  mesh: Reflector;
  update(time: number, night: number): void;
  ripple(x: number, z: number, time: number): void;
}

const shader = {
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    time: { value: 0 },
    night: { value: 0 },
    sunDirection: { value: SUN_DIRECTION },
    ripples: { value: [new THREE.Vector3(0, 0, -100), new THREE.Vector3(0, 0, -100), new THREE.Vector3(0, 0, -100)] },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vReflection;
    varying vec3 vWorld;
    void main() {
      vReflection = textureMatrix * vec4(position, 1.0);
      vec4 world = modelMatrix * vec4(position, 1.0);
      vWorld = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float time, night;
    uniform vec3 sunDirection;
    uniform vec3 ripples[3];
    varying vec4 vReflection;
    varying vec3 vWorld;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }

    // Pendiente de una ola que avanza en una dirección, con su longitud y altura.
    vec2 wave(vec2 p, vec2 direction, float length, float amplitude) {
      float k = 6.2831 / length;
      vec2 d = normalize(direction);
      float phase = dot(p, d) * k - time * sqrt(9.8 * k) * 0.55 + noise(p * 0.7 / length) * 5.0;
      // Crestas más agudas que los valles.
      return d * k * amplitude * cos(phase) * (0.6 + 0.8 * pow(sin(phase) * 0.5 + 0.5, 2.0));
    }

    vec2 ripplesSlope(vec2 p) {
      vec2 slope = vec2(0.0);
      for (int i = 0; i < 3; i++) {
        float age = time - ripples[i].z;
        if (age > 0.0 && age < 5.0) {
          vec2 away = p - ripples[i].xy;
          float d = length(away) - age * 7.0;
          slope += normalize(away) * cos(d * 2.2) * exp(-abs(d) * 0.6) * (1.0 - age / 5.0) * 0.6;
        }
      }
      return slope;
    }

    void main() {
      vec2 p = vWorld.xz;
      float distanceToCamera = length(cameraPosition - vWorld);
      // Lejos, las olas pequeñas se promedian para que no parpadeen.
      float near = 1.0 / (1.0 + distanceToCamera * 0.016);
      float middle = 1.0 / (1.0 + distanceToCamera * 0.006);

      vec2 slope = wave(p, vec2(0.35, 1.0), 23.0, 0.17) * middle;
      slope += wave(p, vec2(-0.55, 1.0), 13.0, 0.10) * middle;
      slope += wave(p, vec2(0.9, 0.6), 7.3, 0.055) * middle;
      slope += wave(p, vec2(-0.2, 1.0), 4.1, 0.030) * near;
      slope += wave(p, vec2(1.0, -0.15), 2.3, 0.017) * near;
      // Rizado fino del viento.
      vec2 q = p * 1.15 + vec2(time * 0.5, time * 0.35);
      vec2 e = vec2(0.15, 0.0);
      slope += vec2(noise(q + e.xy) - noise(q - e.xy), noise(q + e.yx) - noise(q - e.yx)) * 0.55 * near;
      q = p * 3.1 - vec2(time * 0.8, -time * 0.55);
      slope += vec2(noise(q + e.xy) - noise(q - e.xy), noise(q + e.yx) - noise(q - e.yx)) * 0.28 * near * near;
      // Manchas de calma y de viento.
      slope *= 0.55 + noise(p * 0.025 + time * 0.02) * 0.9;
      slope += ripplesSlope(p);

      vec3 normal = normalize(vec3(-slope.x, 1.0, -slope.y));
      vec3 view = normalize(cameraPosition - vWorld);

      // El reflejo se estira en vertical, como en el mar real.
      vec4 uv = vReflection;
      vec2 bend = normal.xz * vec2(0.05, 0.11) * uv.w / (1.0 + distanceToCamera * 0.012);
      float blur = 0.012 * uv.w * (1.0 - near * 0.5);
      uv.xy += bend;
      vec3 reflected = texture2DProj(tDiffuse, uv).rgb * 0.5;
      reflected += texture2DProj(tDiffuse, uv + vec4(0.0, blur, 0.0, 0.0)).rgb * 0.25;
      reflected += texture2DProj(tDiffuse, uv - vec4(0.0, blur, 0.0, 0.0)).rgb * 0.25;

      float facing = max(dot(view, normal), 0.0);
      float fresnel = 0.05 + 0.95 * pow(1.0 - facing, 4.0);
      vec3 deep = mix(vec3(0.0035, 0.0125, 0.0190), vec3(0.0006, 0.0022, 0.0050), night);
      // Luz que atraviesa las crestas.
      deep += vec3(0.004, 0.017, 0.016) * clamp(length(slope) * 1.6, 0.0, 1.0) * (1.0 - night);
      vec3 color = mix(deep, reflected, clamp(fresnel, 0.0, 0.95));

      vec3 mirrored = reflect(-view, normal);
      float sun = max(dot(mirrored, sunDirection), 0.0);
      float glitter = pow(sun, 900.0) * 5.0 + pow(sun, 130.0) * 0.55;
      color += vec3(1.0, 0.42, 0.11) * glitter * (1.0 - night);
      // De noche, un rastro de luna.
      vec3 moon = normalize(vec3(0.5, 0.35, -0.8));
      color += vec3(0.35, 0.42, 0.55) * pow(max(dot(mirrored, moon), 0.0), 400.0) * night;

      vec3 haze = mix(vec3(0.36, 0.12, 0.045), vec3(0.040, 0.012, 0.022), night);
      color = mix(color, haze, smoothstep(180.0, 600.0, distanceToCamera));
      gl_FragColor = vec4(color, 1.0);
    }`,
};

export function createWater(resolution: number): Water {
  const mesh = new Reflector(new THREE.PlaneGeometry(1400, 1400), {
    textureWidth: resolution,
    textureHeight: resolution,
    clipBias: 0.003,
    shader,
  });
  mesh.rotation.x = -Math.PI / 2;
  const uniforms = (mesh.material as THREE.ShaderMaterial).uniforms;
  let next = 0;

  return {
    mesh,
    update(time, night) {
      uniforms.time!.value = time;
      uniforms.night!.value = night;
    },
    ripple(x, z, time) {
      (uniforms.ripples!.value as THREE.Vector3[])[next]!.set(x, z, time);
      next = (next + 1) % 3;
    },
  };
}
