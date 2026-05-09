// vite.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  optimizeDeps: {
    include: ['@chenglou/pretext'],
  },
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
