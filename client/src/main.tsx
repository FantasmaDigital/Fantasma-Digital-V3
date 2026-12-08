import '@fontsource/big-shoulders-display/700';
import '@fontsource/big-shoulders-display/900';
import '@fontsource/inter/300.css';
import '@fontsource/inter/500.css';
import '@fontsource/jetbrains-mono/400.css';
import 'lenis/dist/lenis.css';
import './presentation/styles/global.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { startAnalytics } from './infrastructure/analytics/analytics';

if (import.meta.env.PROD) {
  startAnalytics({ gaId: import.meta.env.VITE_GA_ID, clarityId: import.meta.env.VITE_CLARITY_ID });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
