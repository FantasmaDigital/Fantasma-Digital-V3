/** Scroll suave y parallax declarativo mediante atributos `data-*`. */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useEffect, type RefObject } from 'react';

gsap.registerPlugin(ScrollTrigger);

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let lenis: Lenis | null = null;

export function scrollToTarget(target: number | HTMLElement, immediate = false): void {
  if (lenis) lenis.scrollTo(target, { immediate, force: true });
  else if (typeof target === 'number') window.scrollTo(0, target);
  else target.scrollIntoView();
}

/** Congela la página mientras hay una capa a pantalla completa encima. */
export function lockScroll(locked: boolean): void {
  document.documentElement.style.overflow = locked ? 'hidden' : '';
  if (locked) lenis?.stop();
  else lenis?.start();
}

export function useSmoothScroll(): void {
  useEffect(() => {
    // La posición al navegar la decide la aplicación: al recargar se empieza arriba.
    window.history.scrollRestoration = 'manual';
    if (prefersReducedMotion()) return;
    const instance = new Lenis({ lerp: 0.09 });
    lenis = instance;
    instance.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      instance.destroy();
      lenis = null;
    };
  }, []);
}

/**
 * Activa los efectos dentro de `scope`:
 * - `data-speed="0.3"`: desplazamiento vertical relativo (negativo = sentido contrario).
 * - `data-drift="-20"`: desplazamiento horizontal en % mientras la sección cruza la pantalla.
 * - `data-reveal`: aparece al entrar.
 * - `data-words`: las palabras (`span`) se encienden con el scroll.
 */
export function useParallax(scope: RefObject<HTMLElement | null>, key?: string): void {
  useEffect(() => {
    if (!scope.current || prefersReducedMotion()) return;
    const context = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-speed]').forEach((element) => {
        const distance = Number(element.dataset.speed) * 220;
        gsap.fromTo(
          element,
          { y: distance },
          {
            y: -distance,
            ease: 'none',
            scrollTrigger: { trigger: element.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
          },
        );
      });

      gsap.utils.toArray<HTMLElement>('[data-drift]').forEach((element) => {
        gsap.fromTo(
          element,
          { xPercent: 0 },
          {
            xPercent: Number(element.dataset.drift),
            ease: 'none',
            scrollTrigger: { trigger: element, start: 'top bottom', end: 'bottom top', scrub: true },
          },
        );
      });

      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((element) => {
        gsap.from(element, {
          autoAlpha: 0,
          y: 48,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: { trigger: element, start: 'top 88%' },
        });
      });

      gsap.utils.toArray<HTMLElement>('[data-words]').forEach((element) => {
        gsap.from(element.querySelectorAll('span'), {
          opacity: 0.12,
          stagger: 0.1,
          ease: 'none',
          scrollTrigger: { trigger: element, start: 'top 80%', end: 'bottom 45%', scrub: true },
        });
      });
    }, scope.current);

    return () => context.revert();
  }, [scope, key]);
}
