import { fileURLToPath } from 'node:url';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import tanstackRouter from '@tanstack/router-plugin/vite';
import layerByPath from './scripts/postcss-layer-by-path.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://vite.dev/config/
// Тесты — в отдельном vitest.config.ts (см. FRONTEND_CODE_STYLE.md, раздел 11).
export default defineConfig({
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  css: {
    postcss: {
      plugins: [layerByPath],
    },
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler',
        importers: [
          {
            findFileUrl(url: string) {
              if (!url.startsWith('@/')) return null;
              return new URL('file://' + path.resolve(__dirname, 'src', url.slice(2)));
            },
          },
        ],
      },
    },
  },
  server: {
    port: 5173,
  },
});