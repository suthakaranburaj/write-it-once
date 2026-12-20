// Searches everything that becomes public with the repository: the files, and every commit with its message and author.
// The private words of the owner stand one per line in a file outside of it: KIT_PRIVATE_WORDS=<file> node --test <this file>
// A finding names the place and never the word, because the output of a test can end up in a public log.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { REPOSITORY } from '../lib/try-project.mjs';

// Made-up addresses, the hidden address that GitHub gives to every account, the ones that GitHub itself signs with,
// and file names behind an @, as in @AGENTS.md.
const PUBLIC_ADDRESS =
  /@(?:[\w-]+\.)?(?:example\.(?:com|org|net)|noreply\.github\.com)$|^(?:noreply|support)@github\.com$|^a@b\.in$|\.md$/i;
const ADDRESS = /[\w.+-]+@(?:[\w-]+\.)+[a-z]{2,}\b/gi;
const SIGNS = {
  'the folder of a Windows user': /(?:[a-z]:|\/[a-z])[\\/]+users[\\/]+(?!you\b|public\b)\w+/i,
  'a token': /\b(?:gh[pousr]_|github_pat_|npm_|sk-|AKIA|xox[bp]-)[A-Za-z0-9-]{16,}/,
  'a private key': /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
};
const git = (...args) => execFileSync('git', args, { cwd: REPOSITORY, encoding: 'utf8', maxBuffer: 2 ** 30 });

function findPrivate([place, text], words = []) {
  const small = text.toLowerCase();
  return [
    ...words.flatMap((word, index) => (small.includes(word.toLowerCase()) ? [`word ${index + 1} of the list`] : [])),
    ...Object.entries(SIGNS).flatMap(([name, sign]) => (sign.test(text) ? [name] : [])),
    ...((text.match(ADDRESS) ?? []).some((address) => !PUBLIC_ADDRESS.test(address)) ? ['an email address'] : []),
  ].map((what) => `${place}: ${what}`);
}

function readWords() {
  const file = process.env.KIT_PRIVATE_WORDS;
  if (!file) return [];
  const words = readFileSync(file, 'utf8').split(/\r?\n/);
  return words.map((word) => word.trim()).filter(Boolean);
}

/** Pictures are read as text too, because their data can hold the name of a file or a person. */
function listFiles() {
  const files = git('ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0').filter(Boolean);
  return files.map((file) => [file, `${file}\n${readFileSync(path.join(REPOSITORY, file), 'utf8')}`]);
}

const listCommits = () =>
  git('log', '--all', '--text', '-p', '--format=%x00%H%n%an %ae%n%cn %ce%n%B')
    .split('\0')
    .slice(1)
    .map((text) => [`commit ${text.slice(0, 8)}`, text]);

test('finds private words, folders, addresses and tokens, and prints none of them', () => {
  const folder = ['C:', 'Users', 'asha', 'kit'].join('\\');
  const token = `ghp_${'a1'.repeat(18)}`;
  const address = ['asha', 'college.edu'].join('@');
  const findings = findPrivate(['notes.md', `At ACME we use ${folder}, ${token} and ${address}.`], ['other', 'acme']);
  assert.deepEqual(findings, [
    'notes.md: word 2 of the list',
    'notes.md: the folder of a Windows user',
    'notes.md: a token',
    'notes.md: an email address',
  ]);
  const inGitBash = ['', 'c', 'Users', 'asha', 'kit'].join('/');
  assert.deepEqual(findPrivate(['notes.md', inGitBash]), ['notes.md: the folder of a Windows user']);
  const harmless = [
    'C:\\Users\\you, asha@example.com, @AGENTS.md, npm_config_cache',
    'GitHub <noreply@github.com>, dependabot[bot] <support@github.com>',
  ];
  assert.deepEqual(
    harmless.flatMap((text) => findPrivate(['notes.md', text])),
    [],
  );
});

test('no file holds anything private', () => {
  const words = readWords();
  assert.deepEqual(
    listFiles().flatMap((one) => findPrivate(one, words)),
    [],
  );
});

test('no commit holds anything private', () => {
  const words = readWords();
  assert.deepEqual(
    listCommits().flatMap((one) => findPrivate(one, words)),
    [],
  );
});

test(
  'the private words of the owner were searched too',
  { skip: !process.env.KIT_PRIVATE_WORDS && 'needs KIT_PRIVATE_WORDS' },
  () => {
    assert.ok(readWords().length > 0, 'The file with the private words is empty.');
  },
);
