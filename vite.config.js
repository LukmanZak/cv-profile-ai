import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { buatApi } from './server/api.js';

export default defineConfig(({ mode }) => {
  // Awalan '' membaca semua variabel .env. Nilainya hanya dipakai di server, tidak ikut ke browser.
  const api = buatApi(loadEnv(mode, import.meta.dirname, ''));
  return {
    plugins: [react(), {
      name: 'api',
      configureServer: (s) => { s.middlewares.use(api); },
      configurePreviewServer: (s) => { s.middlewares.use(api); },
    }],
    server: { port: 5191 },
  };
});
