// Tries the install commands of the skill packs online. Only runs with KIT_ONLINE=1, because it takes minutes.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { getInstallCommand, listPackCommands } from '../lib/next-steps.mjs';
import packs from '../lib/packs.json' with { type: 'json' };

const online = { skip: process.env.KIT_ONLINE !== '1' && 'needs KIT_ONLINE=1' };

/** The commands are fixed strings from packs.json, so they can run in a shell, as they would for a user. */
function run(command, cwd) {
  const env = { ...process.env, DISABLE_TELEMETRY: '1' };
  const { status, stdout, stderr } = spawnSync(command, { cwd, env, shell: true, encoding: 'utf8' });
  return { exitCode: status, output: `${stdout}${stderr}` };
}

function install(command) {
  const folder = mkdtempSync(path.join(tmpdir(), 'pack-'));
  try {
    const { exitCode, output } = run(command, folder);
    assert.equal(exitCode, 0, output);
    const place = path.join(folder, command.includes('--agent claude-code') ? '.claude/skills' : '.agents/skills');
    const names = existsSync(place) ? readdirSync(place) : [];
    const lock = JSON.parse(readFileSync(path.join(folder, 'skills-lock.json'), 'utf8'));
    return {
      names: names.filter((name) => existsSync(path.join(place, name, 'SKILL.md'))),
      commits: Object.values(lock.skills).map(({ commit }) => commit),
    };
  } finally {
    rmSync(folder, { recursive: true, force: true, maxRetries: 5 });
  }
}

test('every pinned version in packs.json still exists', online, () => {
  assert.equal(run(`npm view ${packs.installer} version`).output.trim(), packs.installer.split('@')[1]);
  for (const { source, version, commands } of packs.packs) {
    const { output } = run(`git ls-remote --tags https://github.com/${source} refs/tags/${version}`);
    assert.match(output, new RegExp(`refs/tags/${version.replaceAll('.', '\\.')}\\b`), source);
    const { plugin } = commands.opencode;
    if (plugin.startsWith('@')) assert.equal(run(`npm view ${plugin} version`).output.trim(), version.slice(1));
    else assert.ok(plugin.endsWith(`#${version}`));
  }
});

test('every npx skills command puts a SKILL.md into an empty folder', online, () => {
  for (const skill of packs.skills) {
    const { names, commits } = install(getInstallCommand(skill, skill.name, 'claude-code'));
    assert.deepEqual(names, [skill.name]);
    assert.deepEqual(commits, [skill.version]);
  }
  const packCommands = Object.keys(packs.tools).flatMap(listPackCommands);
  for (const command of packCommands.filter((line) => line.startsWith('npx'))) {
    assert.ok(install(command).names.length > 1, command);
  }
});
