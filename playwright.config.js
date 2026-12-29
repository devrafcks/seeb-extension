import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.e2e.js',
  fullyParallel: true,
  timeout: 20_000,
  webServer: { command: 'node tests/server.js', port: 4182, reuseExistingServer: false },
});
