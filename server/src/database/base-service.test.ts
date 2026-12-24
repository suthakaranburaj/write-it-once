import { delay } from 'es-toolkit';
import { beforeEach, describe, expect, it } from 'vitest';
import { createBaseService } from '@/database/base-service';
import { getCountsBy } from '@/database/counts';
import { getTotalsByDay } from '@/database/day-totals';
import { withTransaction } from '@/database/transaction';
import type { ListOptions } from '@/database/types';
import { runInBackground, waitForBackgroundWork } from '@/helpers/background';
import { isValidId, newId } from '@/helpers/ids';
import type { Filters } from '@/helpers/input';
import { messages } from '@/messages';
import { notesService } from '@/modules/notes/notes.service';
import type { NoteCreate, NoteRecord, NoteUpdate } from '@/modules/notes/notes.types';
import { createTestNote } from '@tests/support/create-test-note';
import { expectSaved } from '@tests/support/expect-saved';
import { noteModel } from '@tests/support/note-model';
import { checkTestDatabaseName } from '@tests/support/prepare-database';

const notFound = expect.objectContaining({ statusCode: 404, message: messages.notes.notFound }) as Error;
const alreadyExists = expect.objectContaining({ statusCode: 409, message: messages.notes.alreadyExists }) as Error;
const list = (options: Partial<ListOptions> = {}) =>
  notesService.list({ limit: 20, sort: { field: 'createdAt', direction: 'desc' }, ...options });
const listTitles = async (options: Partial<ListOptions>) =>
  (await list(options)).items.map((note) => note.title).sort();

async function readAllPages(options: Omit<ListOptions, 'cursor'>) {
  const titles: string[] = [];
  let cursor: string | null = null;
  do {
    const page = await notesService.list({ ...options, ...(cursor !== null && { cursor }) });
    titles.push(...page.items.map((note) => note.title));
    cursor = page.nextCursor;
  } while (cursor);
  return titles;
}

describe('create, find, update and delete', () => {
  it('sets the id and both times', async () => {
    const note = await createTestNote();
    expect(isValidId(note.id)).toBe(true);
    expect(note.createdAt).toEqual(note.updatedAt);
    expect(Math.abs(Date.now() - note.createdAt.getTime())).toBeLessThan(60_000);
    expect(await notesService.find(note.id)).toEqual(note);
  });

  it('gives null for an unknown id, and 404 when changing or deleting one', async () => {
    expect(await notesService.find(newId())).toBeNull();
    await expect(notesService.update(newId(), { title: 'x' })).rejects.toThrow(notFound);
    await expect(notesService.delete(newId())).rejects.toThrow(notFound);
  });

  it('gives 409 for a title that exists', async () => {
    await createTestNote({ title: 'milk' });
    const other = await createTestNote({ title: 'bread' });
    await expect(createTestNote({ title: 'milk' })).rejects.toThrow(alreadyExists);
    await expect(notesService.update(other.id, { title: 'milk' })).rejects.toThrow(alreadyExists);
  });

  it('changes only the fields that were sent', async () => {
    const { id, updatedAt } = await createTestNote({ title: 'old', body: 'text', createdAt: new Date(0) });
    const changed = await notesService.update(id, { title: 'new', body: undefined });
    expect(changed).toMatchObject({ title: 'new', body: 'text', isPinned: false, createdAt: new Date(0) });
    expect(changed.updatedAt.getTime()).toBeGreaterThanOrEqual(updatedAt.getTime());
    await notesService.update(id, { body: null });
    await expectSaved(id, { title: 'new', body: null });
  });

  it('really deletes', async () => {
    const { id } = await createTestNote();
    await notesService.delete(id);
    expect(await notesService.find(id)).toBeNull();
    expect(await notesService.count()).toBe(0);
  });

  it('says that notes cannot come back', async () => {
    const { id } = await createTestNote();
    await expect(notesService.softDelete(id)).rejects.toThrow(/canRestore/);
    await expect(notesService.restore(id)).rejects.toThrow(/canRestore/);
    await expectSaved(id, {});
  });
});

describe('lists', () => {
  it('pages through rows with the same time without losing or repeating one', async () => {
    const sameTime = new Date('2026-01-31T10:00:00.123Z');
    for (const title of ['a', 'b', 'c', 'd', 'e']) await createTestNote({ title, createdAt: sameTime });
    for (const direction of ['asc', 'desc'] as const) {
      const titles = await readAllPages({ limit: 2, sort: { field: 'createdAt', direction } });
      expect([...titles].sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
    }
  });

  it.each([
    ['title', 'asc', ['a', 'b', 'c', 'd']],
    ['title', 'desc', ['d', 'c', 'b', 'a']],
    ['isPinned', 'asc', ['a', 'c', 'b', 'd']],
    ['isPinned', 'desc', ['d', 'b', 'c', 'a']],
  ] as const)('pages in the order of %s %s', async (field, direction, titles) => {
    for (const title of ['a', 'b', 'c', 'd']) await createTestNote({ title, isPinned: title === 'b' || title === 'd' });
    expect(await readAllPages({ limit: 1, sort: { field, direction } })).toEqual(titles);
  });

  it.each([
    ['100%', '100% done', '100 days'],
    ['a_b', 'a_b test', 'axb test'],
    ['c++', 'C++ notes', 'c notes'],
    ['(1)', 'part (1)', 'part 1'],
    ['a\\b', 'a\\b path', 'ab path'],
    ['.*', 'all .* signs', 'all signs'],
    ["it's", "it's here", 'its here'],
    ['நோட்', 'என் நோட்ஸ்', 'என் புத்தகம்'],
  ])('searches for %s as plain text', async (search, hit, miss) => {
    await createTestNote({ title: hit });
    await createTestNote({ title: miss });
    expect(await listTitles({ search })).toEqual([hit]);
  });

  it('searches in every search field, and an empty search finds everything', async () => {
    await createTestNote({ title: 'a', body: 'buy MILK' });
    await createTestNote({ title: 'b' });
    expect(await listTitles({ search: 'milk' })).toEqual(['a']);
    expect(await listTitles({ search: '' })).toEqual(['a', 'b']);
  });

  it('filters by value, list and range', async () => {
    const days = [1, 2, 3].map((day) => new Date(Date.UTC(2026, 0, day)));
    await createTestNote({ title: 'a', createdAt: days[0], isPinned: true });
    await createTestNote({ title: 'b', createdAt: days[1], body: 'text' });
    await createTestNote({ title: 'c', createdAt: days[2] });
    expect(await listTitles({ filters: { isPinned: true } })).toEqual(['a']);
    expect(await listTitles({ filters: { body: null } })).toEqual(['a', 'c']);
    expect(await listTitles({ filters: { title: { in: ['a', 'c', 'x'] } } })).toEqual(['a', 'c']);
    expect(await listTitles({ filters: { title: { in: [] } } })).toEqual([]);
    expect(await listTitles({ filters: { createdAt: { from: days[1], to: days[2] } } })).toEqual(['b']);
    expect(await listTitles({ filters: { createdAt: { from: days[1] }, isPinned: false } })).toEqual(['b', 'c']);
    expect(await notesService.count({ isPinned: false })).toBe(2);
    expect(await notesService.exists({ title: 'a', isPinned: true })).toBe(true);
    expect(await notesService.exists({ title: 'a', isPinned: false })).toBe(false);
  });

  it.each([[{ $ne: null }], [{ not: null }], [{ contains: '' }], [{}], [{ from: 'x' }], [undefined], [['a']]])(
    'refuses the filter %j',
    async (value) => {
      await createTestNote();
      const filters = { title: value } as unknown as Filters;
      await expect(list({ filters })).rejects.toThrow(expect.objectContaining({ statusCode: 422 }) as Error);
      await expect(notesService.exists(filters)).rejects.toThrow(expect.objectContaining({ statusCode: 422 }) as Error);
    },
  );

  it('stops with a clear error when sorting by a field that can be empty', async () => {
    await expect(list({ sort: { field: 'body', direction: 'asc' } })).rejects.toThrow(
      'Sort by a field that is never empty: body',
    );
  });

  it('refuses the cursor of another order', async () => {
    for (const title of ['a', 'b']) await createTestNote({ title });
    const { nextCursor } = await list({ limit: 1, sort: { field: 'title', direction: 'asc' } });
    await expect(list({ cursor: nextCursor ?? '' })).rejects.toThrow(
      expect.objectContaining({ statusCode: 422 }) as Error,
    );
  });
});

describe('several changes that belong together', () => {
  const otherService = createBaseService<NoteRecord, NoteCreate, NoteUpdate>({
    model: noteModel,
    messages: messages.notes,
  });
  const fail = () => Promise.reject(new Error('third step'));

  it('saves nothing when one step of a transaction fails', async () => {
    const work = withTransaction(async () => {
      const { id } = await createTestNote({ title: 'a' });
      await otherService.create({ title: 'b' });
      expect(await notesService.find(id)).not.toBeNull();
      await fail();
    });
    await expect(work).rejects.toThrow('third step');
    expect(await notesService.count()).toBe(0);
  });

  it('a failed transaction does not undo what somebody else saved in the meantime', async () => {
    let showStarted = () => {};
    const started = new Promise<void>((resolve) => (showStarted = resolve));
    const failing = withTransaction(async () => {
      await createTestNote({ title: 'undone' });
      showStarted();
      await delay(100);
      throw new Error('stop');
    });
    failing.catch(() => {});
    await started;
    const saving = createTestNote({ title: 'kept' });
    await expect(failing).rejects.toThrow('stop');
    await saving;
    expect(await listTitles({})).toEqual(['kept']);
  });

  it('a transaction inside another one belongs to the outer one', async () => {
    const work = withTransaction(async () => {
      await withTransaction(() => otherService.create({ title: 'a' }));
      await fail();
    });
    await expect(work).rejects.toThrow('third step');
    expect(await notesService.count()).toBe(0);
  });

  it('saves everything and gives the result when all steps work', async () => {
    expect(await withTransaction(async () => (await createTestNote({ title: 'a' })).title)).toBe('a');
    expect(await notesService.count()).toBe(1);
  });

  it('createMany saves all or nothing', async () => {
    expect(await notesService.createMany([{ title: 'a' }, { title: 'b', isPinned: true }])).toBe(2);
    await expect(notesService.createMany([{ title: 'c' }, { title: 'a' }])).rejects.toThrow(alreadyExists);
    expect(await listTitles({})).toEqual(['a', 'b']);
    expect(await notesService.createMany([])).toBe(0);
  });

  it('upsert creates, then changes the same row', async () => {
    const save = (body: string) =>
      notesService.upsert({ match: { title: 'a' }, create: { title: 'a', body }, update: { body } });
    const first = await save('one');
    const second = await save('two');
    expect(second).toMatchObject({ id: first.id, body: 'two' });
    expect(await notesService.count()).toBe(1);
  });

  it.each([
    ['no field', {}],
    ['a field without a value', { title: undefined }],
    ['only one value for two fields', { title: 'a', body: undefined }],
  ])('upsert refuses a match with %s, because it would fit other rows too', async (_, match) => {
    const { id } = await createTestNote({ title: 'a', body: 'old' });
    const work = notesService.upsert({ match, create: { title: 'b' }, update: { body: 'new' } });
    await expect(work).rejects.toThrow(messages.database.emptyMatch);
    await expectSaved(id, { body: 'old' });
    expect(await notesService.count()).toBe(1);
  });

  it('work in the background is not part of the transaction that started it', async () => {
    await withTransaction(async () => {
      await createTestNote({ title: 'a' });
      runInBackground('make b', async () => {
        await createTestNote({ title: 'b' });
      });
    });
    await waitForBackgroundWork(5000);
    expect(await listTitles({})).toEqual(['a', 'b']);
  });

  it('upsert makes one row when many ask at the same moment', async () => {
    const save = () => notesService.upsert({ match: { title: 'a' }, create: { title: 'a' }, update: { body: 'x' } });
    const notes = await Promise.all(Array.from({ length: 5 }, save));
    expect(new Set(notes.map((note) => note.id)).size).toBe(1);
  });
});

describe('counts and totals', () => {
  it('counts by a field', async () => {
    for (const isPinned of [false, true, false]) await createTestNote({ isPinned, body: isPinned ? 'x' : null });
    expect(await getCountsBy({ model: noteModel, field: 'isPinned' })).toEqual([
      { value: false, count: 2 },
      { value: true, count: 1 },
    ]);
    expect(await getCountsBy({ model: noteModel, field: 'body' })).toEqual([
      { value: 'x', count: 1 },
      { value: null, count: 2 },
    ]);
    expect(await getCountsBy({ model: noteModel, field: 'isPinned', filters: { isPinned: true } })).toEqual([
      { value: true, count: 1 },
    ]);
  });

  describe('for each day', () => {
    const range = { from: new Date('2026-01-30T18:30:00Z'), to: new Date('2026-02-02T18:30:00Z') };
    const read = (filters?: Filters) =>
      getTotalsByDay({ model: noteModel, dateField: 'createdAt', ...range, timeZone: 'Asia/Kolkata', filters });

    beforeEach(async () => {
      await createTestNote({ createdAt: new Date('2026-01-31T18:29:59Z') });
      await createTestNote({ createdAt: new Date('2026-01-31T18:30:00Z'), isPinned: true, title: 'pinned' });
      await createTestNote({ createdAt: range.to });
    });

    it('counts a note at 18:30 UTC for the next day in India, and fills empty days with 0', async () => {
      expect(await read()).toEqual([
        { day: '2026-01-31', total: 1 },
        { day: '2026-02-01', total: 1 },
        { day: '2026-02-02', total: 0 },
      ]);
    });

    it.each<Filters>([
      { isPinned: true },
      { title: { in: ['pinned'] } },
      { createdAt: { from: new Date('2026-01-31T18:30:00Z') } },
    ])('takes the filter %j', async (filters) => {
      expect((await read(filters)).map(({ total }) => total)).toEqual([0, 1, 0]);
    });

    it('takes only fields that the model has', async () => {
      const wrong = getTotalsByDay({ model: noteModel, dateField: 'created_at; DROP TABLE notes', ...range });
      await expect(wrong).rejects.toThrow(/no field/);
      await expect(read({ body: null, 'x" OR 1=1': 1 })).rejects.toThrow(/no field/);
    });
  });
});

it('refuses a test database whose name does not end in _test', () => {
  for (const url of ['postgresql://u:secret@h/notes', 'mongodb+srv://u:secret@h/notes?x=_test', 'file:./data/app.db']) {
    expect(() => {
      checkTestDatabaseName(url);
    }).toThrow(expect.objectContaining({ message: expect.not.stringContaining('secret') as string }));
  }
  for (const url of [
    'postgresql://u:p@h/notes_test?sslmode=require',
    'mongodb://h/notes_test',
    'file:./data/app_test.db',
  ]) {
    expect(() => {
      checkTestDatabaseName(url);
    }).not.toThrow();
  }
});
