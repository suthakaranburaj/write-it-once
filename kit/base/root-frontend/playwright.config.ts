import { defineConfig } from '@playwright/test';
import { findBrowser } from './scripts/lib/browser.mjs';
import { readProject } from './scripts/lib/project.mjs';
import { readAddresses } from './scripts/lib/running-project.mjs';
import { readSettings } from './scripts/lib/settings-file.mjs';

// On GitHub, the tests use the browser that Playwright installs.
const isOnGitHub = Boolean(process.env.CI);
const project = readProject();
const { website } = readAddresses({ ...readSettings(project.root), ...project });

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: isOnGitHub,
  reporter: 'list',
  // On the first visit, Next.js still has to compile the page.
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: website ?? undefined,
    channel: isOnGitHub ? undefined : (findBrowser() ?? undefined),
    screenshot: 'only-on-failure',
  },
  // start.mjs detects whether this project is already running or another program uses its port.
  webServer: {
    command: 'node scripts/start.mjs',
    wait: { stdout: / is (?:already )?running\./ },
    timeout: 180_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
  },
});
