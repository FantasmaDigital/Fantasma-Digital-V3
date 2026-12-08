/** Orquesta el renderizado y el viaje de la cámara de lo alto de la torre hasta el mar. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { CORE_EXIT, type CreateScene, type ScreenAnchor } from '../../application/scene';
import { TUNNEL_DEPTH, TUNNEL_TOP, createCore } from './core';
import { createLandscape } from './landscape';
import { createTower } from './layers';
import { loadLayerModels, loadModel } from './models';
import { LAYER_HEIGHTS, SUN_DIRECTION } from './palette';
import { caseShots, journeyShots } from './shots';
import { createShowcase, screenFrame } from './showcase';
import { createProduct, productShot } from './product';
import { createSignal } from './signal';
import { createArrival, revealShot } from './arrival';
import { createTouchpoints } from './touchpoints';
import { createSky } from './sky';
import { createStations } from './stations';
import { createWater } from './water';

const smooth = (t: number) => t * t * (3 - 2 * t);
const INTRO_SECONDS = 3.2;

export const createScene: CreateScene = (canvas, { reducedMotion, layerLabels, projects, focus, product }) => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const mobile = window.matchMedia('(max-width: 760px)').matches;
  let pixelRatio = Math.min(window.devicePixelRatio, mobile ? 1.5 : 1.6);
  renderer.setPixelRatio(pixelRatio);

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.shadowMap.enabled = !mobile;

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0x2b1d1c, 0.0022);
  scene.fog = fog;
  const dusk = new THREE.Color(0x2b1d1c);
  const nightFog = new THREE.Color(0x08090d);
  const camera = new THREE.PerspectiveCamera(46, 1, 0.5, 1600);

  const sky = createSky();
  const water = createWater(mobile ? 512 : 1024);
  const landscape = createLandscape({ mobile, pixelRatio });
  const tower = createTower(layerLabels);
  const stations = createStations();
  const showcase = createShowcase(projects, focus?.project);
  const signal = createSignal();
  const arrivalFx = focus ? undefined : createArrival(projects.length);
  const touchpoints = focus ? undefined : createTouchpoints();
  const core = createCore();
  const showpiece = product && !focus ? createProduct() : undefined;
  const spire = tower.group.getObjectByName('spire')!;
  /** Etapa de la última capa: después vienen el núcleo y los proyectos. */
  const lastLayer = LAYER_HEIGHTS.length;
  /** En un caso, la cámara gira alrededor de su isla; en la portada, de la torre. */
  const island = focus ? screenFrame(focus.project) : undefined;
  const pivot = island ? island.centre.clone().setY(0) : new THREE.Vector3();
  const front = island?.out ?? new THREE.Vector3(0, 0, 1);
  const side = island?.right ?? new THREE.Vector3(1, 0, 0);
  const buildShots = (aspect: number) =>
    focus ? caseShots(aspect, focus.project, focus.stops) : journeyShots(aspect, projects.length);
  const ambient = new THREE.HemisphereLight(0xb4bfd0, 0x1c1512, 0.7);
  const sunlight = new THREE.DirectionalLight(0xffb476, 3.4);
  sunlight.position.copy(SUN_DIRECTION).setY(0.28).multiplyScalar(100);
  const rim = new THREE.DirectionalLight(0x9aa8c4, 0.9);
  rim.position.set(60, 50, 40);
  scene.add(sky.mesh, water.mesh, landscape.group, tower.group, stations.group, showcase.group, signal.group);
  if (showpiece) scene.add(showpiece.group);
  if (arrivalFx) scene.add(arrivalFx.group);
  if (touchpoints) scene.add(touchpoints.group);
  scene.add(core.portal, core.tunnel, ambient, sunlight, rim);
  // Los metales reflejan el mismo cielo que se ve.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const reflected = new THREE.Scene();
  const mirrorSky = createSky();
  mirrorSky.update(0, 0.2);
  reflected.add(mirrorSky.mesh);
  const environment = pmrem.fromScene(reflected, 0, 1, 2000);
  scene.environment = environment.texture;
  mirrorSky.mesh.geometry.dispose();
  (mirrorSky.mesh.material as THREE.Material).dispose();
  pmrem.dispose();

  sunlight.castShadow = !mobile;
  sunlight.shadow.mapSize.set(2048, 2048);
  Object.assign(sunlight.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 20, far: 220 });
  sunlight.shadow.bias = -0.0005;
  sunlight.shadow.normalBias = 0.06;
  for (const group of [tower.group, stations.group, showcase.group, ...(showpiece ? [showpiece.group] : [])]) {
    group.traverse((object) => {
      const item = object as THREE.Mesh;
      if (!item.isMesh || !(item.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) return;
      item.castShadow = !(item.material as THREE.Material).transparent;
      item.receiveShadow = true;
    });
  }

  let disposed = false;
  const mixers: THREE.AnimationMixer[] = [];
  loadLayerModels(tower.group, () => disposed, (mixer) => mixers.push(mixer)).catch((error: unknown) => console.warn('No se pudieron leer los modelos', error));

  loadModel('nucleo.glb')
    .then(({ model, mixer }) => {
      if (disposed) return;
      core.setHeart(model);
      mixers.push(mixer);
    })
    .catch((error: unknown) => console.warn('No se pudo cargar el modelo del núcleo', error));

  const outside = [sky.mesh, water.mesh, landscape.group, tower.group, stations.group, showcase.group, signal.group, core.portal];

  const renderTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: mobile ? 0 : 4 });
  const composer = new EffectComposer(renderer, renderTarget);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.4, 1.05);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let shots = buildShots(1);
  let spotlight = productShot(1);
  let panorama = revealShot(1, projects.length);
  // El viaje de la portada tiene una etapa más que encuadres: el interior del núcleo.
  const lastStage = focus ? focus.stops - 1 : shots.length + (showpiece ? 1 : 0);
  let width = 1;
  let height = 1;
  let targetStage = 0;
  let stage = 0;
  let yaw = 0;
  let targetYaw = 0;
  let listener: ((targets: readonly ScreenAnchor[]) => void) | undefined;
  const targets: ScreenAnchor[] = [0, 1, 2].map(() => ({ x: 0, y: 0, focus: 0 }));
  const pointer = new THREE.Vector2();
  const look = new THREE.Vector2();
  const position = new THREE.Vector3();
  const target = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const entry = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const surfacePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const clock = new THREE.Timer();
  let elapsed = 0;
  let intro = reducedMotion ? 1 : 0;
  let running = false;
  let frames = 0;
  let spent = 0;

  const resize = () => {
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    shots = buildShots(camera.aspect);
    spotlight = productShot(camera.aspect);
    panorama = revealShot(camera.aspect, projects.length);
    touchpoints?.setPortrait(camera.aspect < 0.9);
  };

  /** Si el equipo no alcanza ~40 cuadros por segundo, baja la resolución. */
  const adapt = (delta: number) => {
    // Los saltos largos son pausas de la pestaña, no lentitud.
    if (delta > 0.2) return;
    frames++;
    spent += delta;
    if (frames < 90) return;
    if (spent / frames > 0.026 && pixelRatio > 0.8) {
      pixelRatio = Math.max(pixelRatio - 0.25, 0.8);
      resize();
    }
    frames = spent = 0;
  };

  const render = (timestamp?: number) => {
    clock.update(timestamp);
    const raw = clock.getDelta();
    const delta = Math.min(raw, 0.05);
    const motion = reducedMotion ? 0 : delta;
    elapsed += motion;
    if (running) adapt(raw);
    intro = Math.min(intro + delta / INTRO_SECONDS, 1);

    const ease = reducedMotion ? 1 : 1 - Math.exp(-delta * 4);
    stage += (targetStage - stage) * ease;
    yaw += (targetYaw - yaw) * ease;
    look.lerp(pointer, ease);
    // Después del último proyecto viene el producto.
    const travel = focus ? stage : Math.min(stage, shots.length);
    const showing = showpiece ? smooth(THREE.MathUtils.clamp(stage - shots.length, 0, 1)) : 0;
    if (showpiece) showpiece.group.visible = showing > 0.02;

    // La portada hace un alto entre la última capa y los proyectos: el túnel del núcleo.
    const emerge = focus ? 0 : THREE.MathUtils.clamp(travel - lastLayer - 1, 0, 1);
    const surfaced = emerge >= CORE_EXIT;
    const dive = focus || surfaced ? 0 : THREE.MathUtils.clamp(travel - lastLayer, 0, 1);
    const exterior =
      focus || travel <= lastLayer ? travel : travel >= lastLayer + 2 ? travel - 1 : surfaced ? lastLayer + 1 : lastLayer;
    const index = THREE.MathUtils.clamp(Math.floor(exterior), 0, shots.length - 2);
    const mix = smooth(THREE.MathUtils.clamp(exterior - index, 0, 1));
    const from = shots[index]!;
    const to = shots[index + 1]!;

    // Entrada: la cámara llega volando desde lejos.
    const arrival = 1 - Math.pow(1 - intro, 3);
    const drift = focus ? 0 : Math.max(1 - stage, 0) * Math.sin(elapsed * 0.09) * 0.16;
    position.lerpVectors(from.position, to.position, mix);
    target.lerpVectors(from.target, to.target, mix);
    const angle = yaw + drift + (1 - arrival) * 1.1;
    position.sub(pivot).applyAxisAngle(camera.up, angle).add(pivot);
    target.sub(pivot).applyAxisAngle(camera.up, angle).add(pivot);
    position.y += (1 - arrival) * 26;
    position.addScaledVector(front, (1 - arrival) * 45);
    position.addScaledVector(side, look.x * 1.4);
    position.y -= look.y * 0.9;
    // Salida del núcleo: panorámica de todos los proyectos y descenso hasta el primero.
    const exit = surfaced ? (emerge - CORE_EXIT) / (1 - CORE_EXIT) : 0;
    if (surfaced && travel < lastLayer + 2) {
      const settle = smooth(THREE.MathUtils.clamp((exit - 0.5) / 0.5, 0, 1));
      entry.copy(panorama.position).multiplyScalar(1.12 - exit * 0.24).addScaledVector(side, look.x * 2);
      position.lerpVectors(entry, position, settle);
      target.lerpVectors(panorama.target, target, settle);
    }
    if (showing > 0) {
      entry.copy(spotlight.position);
      entry.addScaledVector(side, look.x * 0.5).y -= look.y * 0.3;
      position.lerp(entry, showing);
      target.lerp(spotlight.target, showing);
    }
    // Entrada al núcleo: primero sobre el portal y luego túnel abajo.
    const approach = smooth(THREE.MathUtils.clamp(dive / 0.42, 0, 1));
    const fall = THREE.MathUtils.clamp((dive - 0.42) / 0.58, 0, 1);
    if (dive > 0) {
      const floor = LAYER_HEIGHTS[lastLayer - 1]!;
      entry.set(look.x * 0.12, floor + 2.4, 0.9);
      position.lerp(entry, approach);
      position.y += Math.sin(approach * Math.PI) * 3.5;
      target.lerp(entry.set(0, floor - 4, 0), smooth(Math.min(approach * 1.5, 1)));
      const depth = fall * (TUNNEL_DEPTH - 22) + (emerge / CORE_EXIT) * 12;
      position.y -= depth;
      target.y -= depth;
    }
    camera.position.copy(position);
    camera.lookAt(target);
    camera.rotateZ(fall * 2.2);

    const inside = dive > 0 && camera.position.y < TUNNEL_TOP + 0.4;
    outside.forEach((object) => (object.visible = !inside));
    core.tunnel.visible = inside;
    const open = smooth(THREE.MathUtils.clamp(dive / 0.3, 0, 1));
    core.update(elapsed, open);
    if (inside) core.portal.visible = false;
    spire.scale.setScalar(Math.max(1 - open, 0.001));
    signal.retract(dive > 0.08);
    // Las antenas del modelo se retiran para no cruzarse con la cámara.
    const retractable = tower.group.getObjectByName('retraible');
    if (retractable) retractable.visible = dive <= 0.08;

    // La noche cae al bajar por las capas; al salir del núcleo asoma otra vez el horizonte.
    const night = focus ? 0.5 : surfaced ? 0.7 : THREE.MathUtils.clamp((travel - 0.4) / 3.4, 0, 1);
    sunlight.intensity = 3.4 - night * 2.7;
    ambient.intensity = 0.7 - night * 0.2;
    scene.environmentIntensity = 1.15 - night * 0.45;
    // De noche la luz de relleno hace de luna y recorta las estructuras.
    rim.intensity = 0.9 + night * 1.3;
    fog.color.copy(dusk).lerp(nightFog, night);

    sky.update(elapsed, night);
    water.update(elapsed, night);
    landscape.update(elapsed, night);
    tower.update(elapsed, motion);
    mixers.forEach((mixer) => mixer.update(motion));
    stations.update(elapsed, motion);
    showcase.update(elapsed, motion);
    signal.update(elapsed, motion);
    // El efecto se apaga durante el descenso para no velar el proyecto.
    arrivalFx?.update(elapsed, exit, travel < lastLayer + 2 ? 1 - smooth(THREE.MathUtils.clamp((exit - 0.5) / 0.28, 0, 1)) : 0);
    showpiece?.update(elapsed, showing);
    // Los proyectos se hunden para no confundirse con la torre del producto.
    showcase.group.position.y = -showing * 14;
    // La capa que mira la cámara, con sus objetivos.
    const current = Math.round(travel) - 1;
    const playing = intro >= 1 && !inside && !surfaced && current >= 0 && current < lastLayer;
    touchpoints?.update(elapsed, playing ? current : -1);
    composer.render(delta);

    if (listener && touchpoints) {
      const facing = playing ? Math.max(1 - Math.abs(travel - current - 1) * 2.5, 0) * (1 - showing) : 0;
      targets.forEach((point, i) => {
        point.focus = facing;
        if (!facing) return;
        touchpoints.spot(current, i, projected).project(camera);
        point.x = (projected.x * 0.5 + 0.5) * width;
        point.y = (0.5 - projected.y * 0.5) * height;
      });
      listener(targets);
    }
  };

  const setRunning = (next: boolean) => {
    if (next === running) return;
    running = next;
    renderer.setAnimationLoop(next ? render : null);
  };

  const observer = new ResizeObserver(() => {
    resize();
    render();
  });
  observer.observe(canvas);
  resize();
  render();
  setRunning(true);

  return {
    setStage(next) {
      const clamped = THREE.MathUtils.clamp(next, 0, lastStage);
      // Al seguir descendiendo, el giro manual se deshace poco a poco.
      targetYaw *= Math.max(1 - Math.abs(clamped - targetStage), 0);
      targetStage = clamped;
    },
    setPointer: (x, y) => void pointer.set(x, y),
    orbit: (delta) => void (targetYaw = THREE.MathUtils.clamp(targetYaw + delta, -1.1, 1.1)),
    projectAt() {
      raycaster.setFromCamera(new THREE.Vector2(pointer.x, -pointer.y), camera);
      const hit = showcase.group.visible ? raycaster.intersectObjects(showcase.screens)[0] : undefined;
      return hit ? showcase.screens.indexOf(hit.object as THREE.Mesh) : null;
    },
    ping() {
      signal.send();
      raycaster.setFromCamera(new THREE.Vector2(pointer.x, -pointer.y), camera);
      const hit = raycaster.ray.intersectPlane(surfacePlane, new THREE.Vector3());
      if (hit) water.ripple(hit.x, hit.z, elapsed);
    },
    onTargets: (next) => void (listener = next),
    hit: (layer, index, completes) => {
      touchpoints?.hit(layer, index, completes);
      signal.send();
    },
    setRunning,
    dispose() {
      disposed = true;
      setRunning(false);
      observer.disconnect();
      listener = undefined;
      scene.traverse((object) => {
        const item = object as Partial<THREE.Mesh>;
        item.geometry?.dispose();
        const materials = Array.isArray(item.material) ? item.material : [item.material];
        materials.forEach((material) => {
          // También las texturas de relieve y rugosidad, propias o de un modelo.
          Object.values(material ?? {}).forEach((value) => (value as THREE.Texture | null)?.isTexture && (value as THREE.Texture).dispose());
          material?.dispose();
        });
      });
      water.mesh.dispose();
      environment.dispose();
      bloom.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
};
