import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fillTemplate } from '../lib/template.mjs';

test('keeps the lines of chosen parts, drops the others, fills in values', () => {
  const text = 'Hello {{name}}\n[frontend] Pages are in client/\n[mongodb] Uses MongoDB\nEnd\n';
  assert.equal(
    fillTemplate(text, { tags: ['frontend'], values: { name: 'Mess app' } }),
    'Hello Mess app\nPages are in client/\nEnd\n',
  );
});

test('leaves lines alone that start with another word in brackets', () => {
  assert.equal(fillTemplate('[link] stays\n[x] too\n', { tags: [], values: {} }), '[link] stays\n[x] too\n');
});

test('fails when a value is missing', () => {
  assert.throws(() => fillTemplate('{{name}}', { tags: [], values: {} }), /Missing value: name/);
});

test('inserts a value with $ signs unchanged', () => {
  assert.equal(fillTemplate('{{about}}', { tags: [], values: { about: "costs $& and $'" } }), "costs $& and $'");
});

test('leaves the ${{ ... }} of a GitHub workflow alone', () => {
  assert.equal(fillTemplate('ref: ${{ github.ref }}', { tags: [], values: {} }), 'ref: ${{ github.ref }}');
});
