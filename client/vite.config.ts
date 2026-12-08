import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { seoPages } from './tools/seoPlugin';

export default defineConfig({
  plugins: [react(), seoPages()],
  server: {
    port: Number(process.env.PORT) || 5173,
    // En desarrollo, /api se reenvía al servidor local.
    proxy: { '/api': 'http://localhost:6677' },
  },
  build: { chunkSizeWarningLimit: 700 },
});
