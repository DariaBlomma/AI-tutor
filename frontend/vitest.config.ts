import path from 'node:path';
import { fileURLToPath } from 'node:url';
// defineConfig из vitest/config: отдельный конфиг тестов, чтобы не мешать vite.config.ts
// (версии vite у проекта и vitest различаются — секция test в vite.config.ts ломает типы сборки).
import { defineConfig } from 'vitest/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Vitest, чикагская школа — чистые функции без моков (FRONTEND_CODE_STYLE.md, раздел 11).
// jsdom подключается точечно комментарием `// @vitest-environment jsdom` в файлах, которым нужен DOM.
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/__tests__/**/*.test.{ts,tsx}'],
  },
});
