/** Efectos globales: puntero de punto y aro, y barra de progreso de lectura. */
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../hooks/motion';

const CLICKABLE = 'a, button, label, [role="button"], select';
const TEXT_FIELD = 'textarea, input:not([type="checkbox"], [type="radio"], [type="submit"], [type="button"])';

export function Effects() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = progress.current!;
    const point = dot.current!;
    const halo = ring.current!;
    const root = document.documentElement;
    const mouse = window.matchMedia('(pointer: fine)').matches;
    const ease = prefersReducedMotion() ? 1 : 0.32;
    let x = -100;
    let y = -100;
    let currentX = x;
    let currentY = y;
    let frame = 0;

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      // En la primera lectura el aro aparece donde está el ratón, sin viajar desde fuera.
      if (x < 0) [currentX, currentY] = [event.clientX, event.clientY];
      x = event.clientX;
      y = event.clientY;
      point.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      const target = event.target as Element;
      root.dataset.pointer = target.closest(TEXT_FIELD) ? 'text' : target.closest(CLICKABLE) ? 'action' : 'idle';
    };
    const onDown = () => root.classList.add('pointer-down');
    const onUp = () => root.classList.remove('pointer-down');
    const onLeave = () => delete root.dataset.pointer;

    const loop = () => {
      currentX += (x - currentX) * ease;
      currentY += (y - currentY) * ease;
      halo.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    if (mouse) {
      root.classList.add('custom-pointer');
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerdown', onDown);
      window.addEventListener('pointerup', onUp);
      root.addEventListener('mouseleave', onLeave);
    }

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      root.removeEventListener('mouseleave', onLeave);
      root.classList.remove('custom-pointer', 'pointer-down');
      delete root.dataset.pointer;
    };
  }, []);

  return (
    <>
      <div className="pointer pointer--ring" ref={ring} aria-hidden="true" />
      <div className="pointer pointer--dot" ref={dot} aria-hidden="true" />
      <div className="progress" ref={progress} aria-hidden="true" />
    </>
  );
}
