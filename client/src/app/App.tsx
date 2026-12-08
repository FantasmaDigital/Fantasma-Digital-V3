import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Effects } from '../presentation/components/Effects';
import { Footer, Header, WhatsAppButton } from '../presentation/components/Chrome';
import { scrollToTarget, useSmoothScroll } from '../presentation/hooks/motion';
import { HomePage } from '../presentation/pages/HomePage';
import {
  IntakePage,
  NotFoundPage,
  PhilosophyPage,
  ProjectPage,
  ServicePage,
  SolutionsPage,
} from '../presentation/pages/InnerPages';

/** Rutas de la V2 que ya no existen como página propia. */
const LEGACY_ROUTES: Record<string, string> = {
  '/landing': '/',
  '/ecosystem': '/solutions',
  '/stack': '/solutions',
  '/deployed': '/',
  '/eng/dossier': '/',
  '/eng/hud': '/',
};

/** Al navegar: arriba de la página, o hasta el ancla indicada. */
function ScrollManager() {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      const anchor = hash ? document.getElementById(hash.slice(1)) : null;
      scrollToTarget(anchor ?? 0, true);
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash, key]);

  return null;
}

export function App() {
  useSmoothScroll();

  return (
    <BrowserRouter>
      <ScrollManager />
      <Effects />
      <a className="skip" href="#contenido">
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/solutions" element={<SolutionsPage />} />
          <Route path="/solutions/:slug" element={<ServicePage />} />
          <Route path="/dossier/:slug" element={<ProjectPage />} />
          <Route path="/philosophy" element={<PhilosophyPage />} />
          <Route path="/intake" element={<IntakePage />} />
          {Object.entries(LEGACY_ROUTES).map(([from, to]) => (
            <Route key={from} path={from} element={<Navigate to={to} replace />} />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
      <WhatsAppButton />
    </BrowserRouter>
  );
}
