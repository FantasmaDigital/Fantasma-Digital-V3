/**
 * Los puntos táctiles de cada capa: orbes que flotan sobre la plataforma, el disparo que
 * sale al tocarlos y el anillo que queda cuando se tocaron todos.
 */
import * as THREE from 'three';
import { dotTexture, glow, mesh, ring } from './kit';
import { LAYER_HEIGHTS, PALETTE, PLATFORM_RADIUS } from './palette';

/** Sitio de cada objetivo respecto al centro de su plataforma. */
const SPOTS = [
  new THREE.Vector3(-3.6, 3.2, 3.2),
  new THREE.Vector3(0.7, 5, 3.6),
  new THREE.Vector3(4.3, 2.3, 3),
] as const;
/** En la última capa los objetivos son ataques: se acercan y hay que frenarlos. */
const ATTACKED = LAYER_HEIGHTS.length - 1;
const THREAT = 0xff6a4d;
const BURST_SECONDS = 0.9;

export function createTouchpoints() {
  const group = new THREE.Group();
  let portrait = false;

  const spot = (layer: number, index: number, time: number, out: THREE.Vector3) => {
    out.copy(SPOTS[index]!);
    if (portrait) out.x *= 0.72;
    out.y += Math.sin(time * 1.6 + index * 2.1) * 0.25;
    if (layer === ATTACKED) out.multiplyScalar(1.25 - ((time * 0.16 + index * 0.33) % 1) * 0.35);
    out.y += LAYER_HEIGHTS[layer]!;
    return out;
  };

  const shell = new THREE.OctahedronGeometry(0.2, 0);
  const orbs = LAYER_HEIGHTS.map((_, layer) =>
    SPOTS.map(() => {
      const color = layer === ATTACKED ? THREAT : PALETTE.amber;
      const orb = new THREE.Group();
      const solid = mesh(shell, glow(color, 2.8));
      const halo = ring(0.38, 0.012, glow(color, 1.6));
      orb.add(solid, halo);
      group.add(orb);
      return { orb, solid, halo, done: false };
    }),
  );

  const secured = LAYER_HEIGHTS.map((y) => {
    const halo = ring(PLATFORM_RADIUS + 0.7, 0.09, glow(PALETTE.amber, 3.4), y + 0.2);
    halo.visible = false;
    group.add(halo);
    return halo;
  });

  const sprite = new THREE.SpriteMaterial({
    map: dotTexture(), color: 0xffd98a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const bursts: { born: number; from: THREE.Vector3; to: THREE.Vector3; head: THREE.Sprite; wave: THREE.Mesh }[] = [];
  let now = 0;

  return {
    group,
    spot: (layer: number, index: number, out: THREE.Vector3) => spot(layer, index, now, out),
    setPortrait: (next: boolean) => void (portrait = next),
    hit(layer: number, index: number, completes: boolean) {
      const target = orbs[layer]?.[index];
      if (!target) return;
      target.done = true;
      const from = spot(layer, index, now, new THREE.Vector3());
      const to = new THREE.Vector3(0, LAYER_HEIGHTS[layer]! + 0.6, 0);
      const head = new THREE.Sprite(sprite);
      const wave = ring(1, 0.05, glow(PALETTE.amber, 3, 1), to.y);
      group.add(head, wave);
      bursts.push({ born: now, from, to, head, wave });
      if (completes) secured[layer]!.visible = true;
    },
    /** `current` es la capa que mira la cámara, o -1 si no hay ninguna. */
    update(time: number, current: number) {
      now = time;
      orbs.forEach((layer, l) =>
        layer.forEach(({ orb, solid, halo, done }, i) => {
          orb.visible = l === current && !done;
          if (!orb.visible) return;
          spot(l, i, time, orb.position);
          solid.rotation.set(time * 0.9, time * 1.3 + i, 0);
          halo.rotation.set(time * 1.1 + i, time * 0.7, 0);
        }),
      );
      secured.forEach((halo, i) => halo.visible && halo.scale.setScalar(1 + Math.sin(time * 2 + i) * 0.02));
      for (let i = bursts.length - 1; i >= 0; i--) {
        const { born, from, to, head, wave } = bursts[i]!;
        const t = (time - born) / BURST_SECONDS;
        if (t >= 1) {
          group.remove(head, wave);
          wave.geometry.dispose();
          (wave.material as THREE.Material).dispose();
          bursts.splice(i, 1);
          continue;
        }
        head.position.lerpVectors(from, to, Math.min(t * 2.2, 1));
        head.scale.setScalar(3 * (1 - t));
        const spread = Math.max(t - 0.4, 0) / 0.6;
        wave.visible = spread > 0;
        wave.scale.setScalar(0.5 + spread * (PLATFORM_RADIUS + 1.5));
        (wave.material as THREE.MeshBasicMaterial).opacity = 1 - spread;
      }
    },
  };
}
