// Automatic tests for NotePad Studio. Run with: npm test
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  timeout: 60000,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:8799', trace: 'retain-on-failure', permissions: ['clipboard-read', 'clipboard-write'] },
  webServer: { command: 'node tests/serve.mjs 8799', url: 'http://localhost:8799', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: /phone\.spec/ },
    { name: 'phone', use: { ...devices['Pixel 7'] }, testMatch: /phone\.spec/ }
  ]
});
