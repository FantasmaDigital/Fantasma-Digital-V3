/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_GA_ID?: string;
  readonly VITE_CLARITY_ID?: string;
}

// Este paquete exporta sus hojas de estilo sin la extensión `.css`.
declare module '@fontsource/big-shoulders-display/*';
