import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const LOCAL_SERVER = process.env.MORRIS_SERVER ?? 'http://127.0.0.1:3000';

export default defineConfig({
  plugins: [react()],
  resolve: {
    // The web game's source: the rules engine and the board's pure helpers.
    // Shared hooks must use this package's React, not the web game's copy.
    dedupe: ['react', 'react-dom'],
    alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) },
  },
  // In a browser, online play goes to a web game running on this computer.
  server: { proxy: { '/api': LOCAL_SERVER } },
  preview: { proxy: { '/api': LOCAL_SERVER } },
  // iOS 16 is the oldest system Capacitor 9 supports.
  build: { target: 'safari16' },
  test: { include: ['src/**/*.test.ts'] },
});
