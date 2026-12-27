import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

const chrome = ['/usr/bin/google-chrome'];
if (process.platform === 'darwin') chrome.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 60000,
  expect: { timeout: 10000 },
  use: {
    browserName: 'chromium',
    launchOptions: {
      args: ['--disable-crash-reporter'],
      executablePath: process.env.PLAYWRIGHT_CHROME_PATH || chrome.find(path => existsSync(path)),
    },
    viewport: { width: 1440, height: 1100 },
  },
});
