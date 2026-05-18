import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  baseURL: 'https://eventhub.rahulshettyacademy.com',
  testDir: './tests',
  retries: 0,
  reporter: 'html',
  projects: [
    {
      name: 'chromium',
      use: {headless: false, ...devices['Desktop Chrome'] },
    },
    /*{
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },*/
  ],
});