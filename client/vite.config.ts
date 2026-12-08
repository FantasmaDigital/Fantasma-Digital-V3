import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: Number(process.env.PORT) || 5173,
    // En desarrollo, /api se reenvía al servidor local.
    proxy: { '/api': 'http://localhost:6677' },
  },
  build: { chunkSizeWarningLimit: 700 },
});
