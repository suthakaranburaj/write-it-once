import { existsSync, readFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';
import { DEFAULT_BACKEND_URL } from './src/constants/addresses';
import { readPublicSettings } from './src/helpers/public-settings';

const PROJECT_FOLDER = fileURLToPath(new URL('..', import.meta.url));
const ENV_FILE = fileURLToPath(new URL('../.env', import.meta.url));

// Never load the whole .env here: a secret in this process could end up in a page.
const publicSettings = existsSync(ENV_FILE) ? readPublicSettings(readFileSync(ENV_FILE, 'utf8')) : {};
// Existing environment variables take precedence over the file, as they do on the server.
for (const [name, value] of Object.entries(publicSettings)) process.env[name] ??= value;

const SAFE_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
];

// This computer's addresses in the local network, such as 192.168.1.20.
const ownAddresses = Object.values(networkInterfaces()).flatMap((all) => (all ?? []).map(({ address }) => address));

const config: NextConfig = {
  poweredByHeader: false,
  experimental: { agentUpgrade: false },
  // A phone in the same network opens the page through one of these, and next dev blocks unknown origins.
  allowedDevOrigins: ownAddresses,
  // Otherwise a lockfile in the user's home folder can make Next.js pick that folder as the project root.
  turbopack: { root: PROJECT_FOLDER },
  headers: () => Promise.resolve([{ source: '/:path*', headers: SAFE_HEADERS }]),
  // The browser only talks to the website. Next.js forwards API requests to the server.
  rewrites: () => {
    const destination = new URL('/api/:path*', process.env.BACKEND_URL ?? DEFAULT_BACKEND_URL).href;
    return Promise.resolve([{ source: '/api/:path*', destination }]);
  },
};

export default config;
