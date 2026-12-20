import { existsSync } from 'node:fs';
import path from 'node:path';
import { runTool } from './run-tool.mjs';

// Where Playwright looks for them too. Chrome comes first.
const BROWSERS = {
  chrome: {
    win32: 'Google/Chrome/Application/chrome.exe',
    darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    linux: '/opt/google/chrome/chrome',
  },
  msedge: {
    win32: 'Microsoft/Edge/Application/msedge.exe',
    darwin: '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    linux: '/opt/microsoft/msedge/msedge',
  },
};

/**
 * Finds an installed browser for the browser tests, so that nothing has to be downloaded. Every Windows PC has Edge.
 * @returns {'chrome' | 'msedge' | null}
 */
export function findBrowser(isThere = existsSync) {
  const { platform, env } = process;
  const isWindows = platform === 'win32';
  const folders = isWindows ? [env.LOCALAPPDATA, env.PROGRAMFILES, env['PROGRAMFILES(X86)']] : ['/'];
  const isInstalled = (name) => {
    const file = BROWSERS[name][platform];
    return folders.some((folder) => folder && file && isThere(path.join(folder, file)));
  };
  return ['chrome', 'msedge'].find(isInstalled) ?? null;
}

/**
 * Downloads Playwright's own browser into the user's folder, for a computer without Chrome and Edge. Setup uses it.
 * @public
 */
export async function installBrowser() {
  const { exitCode } = await runTool('@playwright/test', ['install', 'chromium']);
  return exitCode === 0;
}
