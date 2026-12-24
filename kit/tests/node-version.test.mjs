import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkNodeVersion } from '../../scripts/lib/node-version.mjs';

test('accepts 22.20 and newer, 24, and 26 and newer', () => {
  for (const version of ['22.20.0', '24.0.0', '26.15.0', '27.1.0']) {
    assert.equal(checkNodeVersion(version).isSupported, true, version);
  }
});

test('rejects older versions, 23 and 25 with one line that says what to install', () => {
  for (const version of ['18.20.0', '22.19.9', '23.5.0', '25.9.0']) {
    assert.deepEqual(checkNodeVersion(version), {
      isSupported: false,
      line: `This project needs Node.js 22.20 or newer (not 23 or 25). You have ${version}. Install version 26 from https://nodejs.org`,
    });
  }
});
