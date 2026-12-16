import { defineConfig, devices } from '@playwright/test'

const PORT = 5114
const CI = Boolean(process.env.CI)

// Smoke tests run against the static export in out/, served as plain files the way
// S3 + CloudFront will serve them. Run `npm run build` first.
export default defineConfig({
  testDir: './e2e',
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? 'github' : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'off'
  },
  projects: [
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } }
  ],
  webServer: {
    // Python's stdlib server: no extra npm dependency, and like S3 + CloudFront it
    // maps /projects/ to projects/index.html
    command: `python3 -m http.server ${PORT} --bind 127.0.0.1 --directory out`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !CI
  }
})
