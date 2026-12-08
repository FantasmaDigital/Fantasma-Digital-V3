/** Contrato del mundo 3D. La presentación solo conoce esta interfaz. */
import type { ProjectDisplay } from '../domain/models';

/** Posición en pantalla (px del lienzo) de un punto de la escena. */
export interface ScreenAnchor {
  x: number;
  y: number;
  /** 0 = oculto, 1 = la cámara está frente a él. */
  focus: number;
}

export interface ImmersiveScene {
  /**
   * Portada: 0 = vista general, 1..N = capas, N+1 = interior del núcleo, N+2.. = proyectos
   * y, si lo hay, la última es el producto.
   * Con `focus`: la parada del caso de estudio. Admite valores intermedios.
   */
  setStage(stage: number): void;
  /** Posición del puntero normalizada entre -1 y 1. */
  setPointer(x: number, y: number): void;
  /** Giro adicional de la cámara al arrastrar, en radianes. */
  orbit(delta: number): void;
  /** Índice del proyecto cuya pantalla está bajo el puntero, o null. */
  projectAt(): number | null;
  /** Lanza una señal que recorre la torre y una onda en el agua. */
  ping(): void;
  /** Avisa en cada cuadro dónde quedan los objetivos de la capa actual, para sus botones HTML. */
  onTargets(listener: (targets: readonly ScreenAnchor[]) => void): void;
  /** Efecto de tocar un objetivo; `completes` deja la capa marcada como activada. */
  hit(layer: number, target: number, completes: boolean): void;
  setRunning(running: boolean): void;
  dispose(): void;
}

export interface SceneProject {
  title: string;
  image: string;
  display: ProjectDisplay;
  /** Tecnologías que orbitan la isla en su caso de estudio. */
  tags: readonly string[];
}

/** Punto del tramo núcleo → primer proyecto en el que la cámara sale del túnel. */
export const CORE_EXIT = 0.45;

export interface SceneOptions {
  /** Muestra el caso de un proyecto en lugar del viaje de la portada. */
  focus?: { project: number; stops: number };
  /** Añade al final del viaje la plataforma del producto propio. */
  product?: boolean;
  /** Proyectos que se muestran en las islas alrededor de la torre. */
  projects: readonly SceneProject[];
  reducedMotion: boolean;
  /** Rótulo de cada capa, de arriba abajo. */
  layerLabels: readonly string[];
}

export type CreateScene = (canvas: HTMLCanvasElement, options: SceneOptions) => ImmersiveScene;
