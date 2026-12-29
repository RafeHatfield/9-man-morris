import { defineConfig } from '@playwright/test';

const PORT = 3200;
const phone = (width: number, height: number) => ({
  viewport: { width, height },
  hasTouch: true,
  deviceScaleFactor: 2,
});

export default defineConfig({
  testDir: './e2e',
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${PORT}`, screenshot: 'only-on-failure' },
  projects: [
    // The iPhone SE with Display Zoom on and off, a current iPhone, the largest.
    { name: 'iphone-se-zoomed', use: phone(320, 568) },
    { name: 'iphone-se', use: phone(375, 667) },
    { name: 'iphone', use: phone(393, 852) },
    { name: 'iphone-max', use: phone(440, 956) },
  ],
  webServer: [
    {
      // The real web game, whose server the online tests play through.
      command: 'npm run build && npm run start -- --port 3100',
      cwd: '..',
      url: 'http://127.0.0.1:3100',
      env: { MORRIS_E2E: '1' },
      timeout: 180_000,
    },
    {
      command: `npx vite build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
      url: `http://127.0.0.1:${PORT}`,
      env: { MORRIS_SERVER: 'http://127.0.0.1:3100' },
    },
  ],
});
