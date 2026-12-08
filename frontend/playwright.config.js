import { defineConfig, devices } from '@playwright/test'

const port = process.env.E2E_PORT ?? '43281'
const url = `http://127.0.0.1:${port}`

// Runs against the static demo data (public/data), so no backend is needed.
export default defineConfig({
  testDir: './e2e',
  testMatch: '*.e2e.js',
  fullyParallel: true,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: url,
  },
  webServer: {
    command: `npx vite --host 127.0.0.1 --port ${port} --strictPort`,
    env: { VITE_DATA_MODE: 'static' },
    url,
    reuseExistingServer: !process.env.CI,
  },
})
