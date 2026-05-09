// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  optimizeDeps: {
    include: ['@chenglou/pretext'],
  },
  // @ts-expect-error - vitest types come in Task 2
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
