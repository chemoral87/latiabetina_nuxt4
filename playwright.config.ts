import { defineConfig, devices } from '@playwright/test'
import { e2eEnv } from './tests/e2e/helpers/env'

const local = e2eEnv.app.includes('localhost:3003')

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: './reporters/steps.ts',
  use: {
    baseURL: process.env.E2E_BASE_URL || e2eEnv.app,
    trace: 'on-first-retry',
    // Real Google Chrome. Headless by default; pass --headed for a visible window.
    channel: 'chrome',
    headless: true,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // Only the DEV row needs the local dev server; TEST points at a live host.
  webServer: local
    ? {
        command: 'npm run dev',
        url: 'http://localhost:3003',
        reuseExistingServer: true,
        timeout: 120_000,
      }
    : undefined,
})
