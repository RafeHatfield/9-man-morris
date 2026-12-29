import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    // The web game's source: the rules engine and the board's pure helpers.
    alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) },
  },
  // iOS 16 is the oldest system Capacitor 9 supports.
  build: { target: 'safari16' },
  test: { include: ['src/**/*.test.ts'] },
});
