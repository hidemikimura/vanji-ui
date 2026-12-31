import { defineConfig, devices } from '@playwright/test';

const PORT = 5181;

// 実ブラウザの操作テスト。ドキュメントサイトの本番ビルド（npm run build:site）を開いて、見本をそのまま操作する。
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, locale: 'ja-JP', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } } }],
  webServer: { command: `npx vite preview --config site/vite.config.ts --port ${PORT} --strictPort`, url: `http://localhost:${PORT}`, reuseExistingServer: !process.env.CI },
});
