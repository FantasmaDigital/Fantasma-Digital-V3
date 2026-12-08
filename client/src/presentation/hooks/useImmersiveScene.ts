/** Conecta una página con el mundo 3D: carga, scroll, puntero y limpieza. */
import { useEffect, useRef, useState } from 'react';
import { ambientSound, loadScene } from '../../app/container';
import type { ImmersiveScene, SceneOptions } from '../../application/scene';
import { prefersReducedMotion, scrollToTarget } from './motion';
import { stageFromScroll } from './stageFromScroll';

export type SceneStatus = 'loading' | 'ready' | 'unavailable';

interface Handlers {
  options: () => Omit<SceneOptions, 'reducedMotion'>;
  onReady?: (scene: ImmersiveScene, container: HTMLDivElement) => void;
  onStage?: (stage: number, container: HTMLDivElement) => void;
  /** Clic sin arrastrar. Devuelve true si la página ya lo atendió. */
  onTap?: (scene: ImmersiveScene) => boolean;
}

const INTERACTIVE = 'a, button, input, textarea, select, label';

/** Scroll dentro de la sección en el que la cámara llega a su sitio. */
const restingPoint = (section: HTMLElement) => {
  const spare = Math.max(section.offsetHeight - window.innerHeight, 0);
  // La entrada al núcleo se completa al final de su sección; las demás, al centro.
  return section.dataset.stage === 'core' ? spare : spare / 2;
};

/**
 * Cada elemento con `data-stage` dentro de `root` es una parada de la cámara, en orden.
 * Las funciones se leen solo al montar: para cambiar de mundo, cambia la `key` del componente.
 */
export function useImmersiveScene(handlers: Handlers) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<SceneStatus>('loading');
  const [active, setActive] = useState(0);
  const latest = useRef(handlers);

  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    const container = root.current!;
    let scene: ImmersiveScene | undefined;
    let disposed = false;
    let visible = true;
    let dragging: number | null = null;
    let travelled = 0;
    let current = 0;

    const updateStage = () => {
      const sections = [...container.querySelectorAll<HTMLElement>('[data-stage]')];
      const anchors = sections.map((section) => section.offsetTop + restingPoint(section));
      const stage = stageFromScroll(window.scrollY - container.offsetTop, anchors);
      scene?.setStage(stage);
      const rounded = Math.round(stage);
      if (rounded !== current) ambientSound.chime(rounded);
      current = rounded;
      setActive(rounded);
      latest.current.onStage?.(stage, container);
    };

    const onPointerMove = (event: PointerEvent) => {
      scene?.setPointer((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
      if (dragging === null) return;
      const delta = event.clientX - dragging;
      travelled += Math.abs(delta);
      scene?.orbit(-delta * 0.004);
      dragging = event.clientX;
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!visible || (event.target as Element).closest(INTERACTIVE)) return;
      dragging = event.clientX;
      travelled = 0;
      onPointerMove(event);
    };
    const onPointerUp = () => {
      if (dragging !== null && travelled < 6 && scene && !latest.current.onTap?.(scene)) {
        scene.ping();
        ambientSound.chime(current + 2);
      }
      dragging = null;
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry!.isIntersecting;
      scene?.setRunning(visible);
    });
    observer.observe(container);

    loadScene()
      .then((createScene) => {
        if (disposed) return;
        scene = createScene(canvas.current!, {
          ...latest.current.options(),
          reducedMotion: prefersReducedMotion(),
        });
        latest.current.onReady?.(scene, container);
        scene.setRunning(visible);
        updateStage();
        setStatus('ready');
      })
      .catch((error: unknown) => {
        console.warn('No se pudo iniciar la escena 3D', error);
        if (!disposed) setStatus('unavailable');
      });

    window.addEventListener('scroll', updateStage, { passive: true });
    window.addEventListener('resize', updateStage);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    updateStage();

    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener('scroll', updateStage);
      window.removeEventListener('resize', updateStage);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      scene?.dispose();
    };
  }, []);

  /** Lleva el scroll a la parada `index`. */
  const goTo = (index: number) => {
    const sections = root.current!.querySelectorAll<HTMLElement>('[data-stage]');
    const anchor = (i: number) => sections[i]!.offsetTop + restingPoint(sections[i]!);
    // El final del núcleo es la salida del túnel: el menú lleva a mitad de la caída.
    const target =
      sections[index]!.dataset.stage === 'core'
        ? anchor(index - 1) + (anchor(index) - anchor(index - 1)) * 0.58
        : anchor(index);
    scrollToTarget(root.current!.offsetTop + target);
  };

  return { root, canvas, status, active, goTo };
}
