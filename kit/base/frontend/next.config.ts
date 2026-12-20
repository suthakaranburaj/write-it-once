import { existsSync, readFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';
import { DEFAULT_BACKEND_URL } from './src/constants/addresses';
import { readPublicSettings } from './src/helpers/public-settings';

const PROJECT_FOLDER = fileURLToPath(new URL('..', import.meta.url));
const ENV_FILE = fileURLToPath(new URL('../.env', import.meta.url));

// Never load the whole .env here: a secret in this process can end up in the page.
const publicSettings = existsSync(ENV_FILE) ? readPublicSettings(readFileSync(ENV_FILE, 'utf8')) : {};
// A setting that the computer itself already has wins over the file, the same as on the server.
for (const [name, value] of Object.entries(publicSettings)) process.env[name] ??= value;

const SAFE_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
];

// The addresses of this computer in its network, such as 192.168.1.20.
const ownAddresses = Object.values(networkInterfaces()).flatMap((all) => (all ?? []).map(({ address }) => address));

const config: NextConfig = {
  poweredByHeader: false,
  experimental: { agentUpgrade: false },
  // A phone opens the page through one of these. Without them, Next.js blocks it there while developing.
  allowedDevOrigins: ownAddresses,
  // Without this, a lock file in the user's home folder can make Next.js take that folder for the project.
  turbopack: { root: PROJECT_FOLDER },
  headers: () => Promise.resolve([{ source: '/:path*', headers: SAFE_HEADERS }]),
  // The browser talks only to the website, and Next.js passes every request for data on to the server.
  rewrites: () => {
    const destination = new URL('/api/:path*', process.env.BACKEND_URL ?? DEFAULT_BACKEND_URL).href;
    return Promise.resolve([{ source: '/api/:path*', destination }]);
  },
};

export default config;
