import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vitest';
import { prepareDatabaseFile } from '@/database/database-file';
import { getDatabase, withTransaction } from '@/database/transaction';
import { messages } from '@/messages';
import { notesService } from '@/modules/notes/notes.service';
import { createTestNote } from '@tests/support/create-test-note';

const SERVER = process.cwd();

it('uses the same file no matter from which folder it is started', () => {
  const name = 'folder_check_test.db';
  const environment = {
    ...process.env,
    DATABASE_URL: `file:./data/${name}`,
    TSX_TSCONFIG_PATH: `${SERVER}/tsconfig.json`,
  };
  const run = (cwd: string, ...options: string[]) =>
    execFileSync(process.execPath, options, { cwd, env: environment, encoding: 'utf8' });
  const root = path.dirname(SERVER);
  const seed = path.join(SERVER, 'scripts/seed.ts');
  const prisma = path.join(root, 'node_modules/prisma/build/index.js');
  const remove = () => {
    for (const end of ['', '-wal', '-shm']) rmSync(path.join(SERVER, 'data', `${name}${end}`), { force: true });
  };

  remove();
  try {
    expect(() => run(root, '--import', 'tsx', seed)).toThrow(
      expect.objectContaining({ stderr: `${messages.database.notUpdated}\n` }) as Error,
    );
    run(root, prisma, 'migrate', 'deploy', '--config', 'server/prisma.config.ts');
    expect(run(root, '--import', 'tsx', seed)).toContain(messages.notes.seeded(6));
    expect(run(SERVER, '--import', 'tsx', seed)).toContain(messages.notes.alreadySeeded);
  } finally {
    remove();
  }
});

it('refuses the address of another database, without showing its password', () => {
  const url = 'postgresql://user:secret@example.com/notes';
  expect(() => prepareDatabaseFile(url)).toThrow(/^DATABASE_URL has to start with file: in a project with SQLite\.$/);
});

it('stores times as one fixed text form that sorts correctly', async () => {
  await createTestNote({ createdAt: new Date('2026-01-31T18:30:00Z') });
  const rows = await getDatabase().$queryRaw<{ saved: string }[]>`
    SELECT CAST(created_at AS TEXT) AS saved FROM notes UNION SELECT CAST(updated_at AS TEXT) FROM notes`;
  expect(rows.map(({ saved }) => saved)).toContain('2026-01-31T18:30:00.000+00:00');
  for (const { saved } of rows) expect(saved).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}\+00:00$/);
});

it('has foreign keys and a wait of 5 seconds switched on, and leaves migrations free while the server runs', async () => {
  const database = getDatabase();
  expect(await database.$queryRaw`PRAGMA journal_mode`).toEqual([{ journal_mode: 'delete' }]);
  expect(await database.$queryRaw`PRAGMA foreign_keys`).toEqual([{ foreign_keys: 1n }]);
  expect(await database.$queryRaw`PRAGMA busy_timeout`).toEqual([{ timeout: 5000n }]);
});

it('many writes at the same moment all succeed, also beside transactions', async () => {
  const numbers = Array.from({ length: 20 }, (_, index) => index);
  await Promise.all(
    numbers.map((number) =>
      number % 2 === 0 ? createTestNote() : withTransaction(() => Promise.all([createTestNote(), createTestNote()])),
    ),
  );
  expect(await notesService.count()).toBe(30);
});

it('a search with % gives the newest notes and no error when very many have it', async () => {
  const titles = Array.from({ length: 1500 }, (_, index) => `100% of ${index}`);
  await notesService.createMany(titles.map((title) => ({ title })));
  await createTestNote({ title: '100% newest', createdAt: new Date('2099-01-01') });
  await createTestNote({ title: '100 days' });
  const sort = { field: 'createdAt', direction: 'desc' } as const;
  const { items, nextCursor } = await notesService.list({ limit: 100, sort, search: '100%' });
  expect(items).toHaveLength(100);
  expect(items[0]?.title).toBe('100% newest');
  expect(items.every(({ title }) => title.includes('100%'))).toBe(true);
  expect(nextCursor).not.toBeNull();
});
