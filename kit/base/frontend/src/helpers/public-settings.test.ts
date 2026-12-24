import { expect, it } from 'vitest';
import { readPublicSettings } from '@/helpers/public-settings';

it('returns only the settings that the frontend may know', () => {
  const text =
    'DATABASE_URL=x\nBACKEND_URL=http://127.0.0.1:4000\nCLIENT_PORT=3000\n# note\nNEXT_PUBLIC_MAP_KEY="a b"\nMY_NEXT_PUBLIC_KEY=y\n';
  expect(readPublicSettings(text)).toEqual({
    BACKEND_URL: 'http://127.0.0.1:4000',
    CLIENT_PORT: '3000',
    NEXT_PUBLIC_MAP_KEY: 'a b',
  });
});

it('returns nothing for an empty file', () => {
  expect(readPublicSettings('')).toEqual({});
});
