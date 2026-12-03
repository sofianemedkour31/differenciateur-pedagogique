import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: 'http://localhost:3100',
    browserName: 'chromium',
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {},
    trace: 'retain-on-failure',
  },
  webServer: [
    { command: 'node --import ./tests/register.mjs tests/mock-albert.mjs', port: 3101, reuseExistingServer: false },
    {
      command: 'npm run start -- -p 3100', url: 'http://localhost:3100/api/etat',
      reuseExistingServer: false, timeout: 60000,
      env: { ACCESS_CODE: 'code-de-test-local', ALBERT_API_KEY: '', ALBERT_BASE_URL: 'http://localhost:3101/v1', GRAMMALECTE_URL: '' },
    },
  ],
});
