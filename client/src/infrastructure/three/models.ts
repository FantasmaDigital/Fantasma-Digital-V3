/**
 * Modelos 3D opcionales para las plataformas de la torre.
 * Se declaran en `public/models/manifest.json`; sin entrada, se ve la versión generada por código.
 */
import * as THREE from 'three';
import { LAYER_NAMES, PLATFORM_RADIUS } from './palette';

export interface ModelEntry {
  file: string;
  /** "all" sustituye la plataforma entera; "content" conserva la cubierta y cambia lo de encima. */
  replaces: 'all' | 'content';
  /** Multiplicador sobre el tamaño ajustado automáticamente. */
  scale: number;
  /** Giro vertical en grados. */
  rotation: number;
  /** Desplazamiento vertical en unidades de la escena. */
  lift: number;
}

export type ModelManifest = Partial<Record<(typeof LAYER_NAMES)[number], ModelEntry>>;

const number = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

/** Acepta solo capas conocidas y archivos .glb/.gltf dentro de la carpeta de modelos. */
export function parseManifest(data: unknown): ModelManifest {
  const layers = (data as { layers?: Record<string, Record<string, unknown>> } | null)?.layers ?? {};
  const manifest: ModelManifest = {};
  for (const name of LAYER_NAMES) {
    const entry = layers[name];
    const file = entry?.file;
    if (typeof file !== 'string' || !/^[\w-]+(\/[\w-]+)*\.(glb|gltf)$/i.test(file)) continue;
    manifest[name] = {
      file,
      replaces: entry!.replaces === 'content' ? 'content' : 'all',
      scale: number(entry!.scale, 1) || 1,
      rotation: number(entry!.rotation, 0),
      lift: number(entry!.lift, 0),
    };
  }
  return manifest;
}

/**
 * Escala y posición para que el modelo quepa en la plataforma, centrado.
 * Con "all" su base queda donde estaba el casco; con "content", sobre la cubierta.
 */
export function fitToPlatform(box: THREE.Box3, entry: ModelEntry) {
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  const diameter = entry.replaces === 'all' ? PLATFORM_RADIUS * 2 : PLATFORM_RADIUS * 1.4;
  const scale = (diameter / Math.max(size.x, size.z, 1e-6)) * entry.scale;
  const floor = (entry.replaces === 'all' ? -1.25 : 0) + entry.lift;
  return { scale, position: new THREE.Vector3(-centre.x * scale, floor - box.min.y * scale, -centre.z * scale) };
}

/** Carga un modelo suelto de la carpeta, con el mezclador de su animación. */
export async function loadModel(file: string, folder = '/models/') {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { scene: model, animations } = await new GLTFLoader().setPath(folder).loadAsync(file);
  const mixer = new THREE.AnimationMixer(model);
  animations.forEach((clip) => mixer.clipAction(clip).play());
  return { model, mixer };
}

/** Carga los modelos declarados y los coloca en la torre. Un fallo deja la versión original. */
export async function loadLayerModels(
  tower: THREE.Object3D,
  isDisposed: () => boolean,
  /** Recibe el mezclador de cada modelo animado; quien dibuja debe avanzarlo. */
  onAnimated: (mixer: THREE.AnimationMixer) => void,
  folder = '/models/',
): Promise<void> {
  const response = await fetch(`${folder}manifest.json`);
  if (!response.ok) return;
  const entries = Object.entries(parseManifest(await response.json()));
  if (entries.length === 0) return;

  // El cargador solo se descarga si hay algo que cargar.
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/libs/meshopt_decoder.module.js'),
  ]);
  const loader = new GLTFLoader().setPath(folder).setMeshoptDecoder(MeshoptDecoder);

  await Promise.all(
    entries.map(async ([name, entry]) => {
      try {
        const { scene: model, animations } = await loader.loadAsync(entry.file);
        const layer = tower.getObjectByName(name);
        if (!layer || isDisposed()) return;

        model.rotation.y = THREE.MathUtils.degToRad(entry.rotation);
        const { scale, position } = fitToPlatform(new THREE.Box3().setFromObject(model), entry);
        model.scale.setScalar(scale);
        model.position.copy(position);
        model.traverse((object) => {
          const item = object as THREE.Mesh;
          if (!item.isMesh) return;
          item.castShadow = !(item.material as THREE.Material).transparent;
          item.receiveShadow = true;
        });

        layer.getObjectByName('content')!.visible = false;
        if (entry.replaces === 'all') layer.getObjectByName('base')!.visible = false;
        layer.add(model);
        if (animations.length > 0) {
          const mixer = new THREE.AnimationMixer(model);
          animations.forEach((clip) => mixer.clipAction(clip).play());
          onAnimated(mixer);
        }
      } catch (error) {
        console.warn(`No se pudo cargar el modelo de "${name}"`, error);
      }
    }),
  );
}
