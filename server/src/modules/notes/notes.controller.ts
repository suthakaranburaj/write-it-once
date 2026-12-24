import { sendCreated, sendList, sendSuccess, toPublic } from '@/helpers/answers';
import { mustExist } from '@/helpers/errors';
import { buildFilters, parseSort, type Sort } from '@/helpers/input';
import { messages } from '@/messages';
import { validateRequest } from '@/middleware/validate-request';
import { notesService } from '@/modules/notes/notes.service';
import { noteRequests, noteSchema, type NoteRecord } from '@/modules/notes/notes.types';

const SORT_FIELDS = ['createdAt', 'title'];
const NEWEST_FIRST: Sort = { field: 'createdAt', direction: 'desc' };

const toAnswer = (note: NoteRecord) => toPublic(note, noteSchema.keyof().options);

export const listNotes = validateRequest(noteRequests.list, async ({ query }, response) => {
  const { limit, cursor, search } = query;
  const sort = parseSort(query.sort, SORT_FIELDS, NEWEST_FIRST);
  const filters = buildFilters(query, ['isPinned']);
  const { items, nextCursor } = await notesService.list({ limit, cursor, search, sort, filters });
  sendList(response, { items: items.map(toAnswer), limit, nextCursor, message: messages.notes.listed });
});

export const createNote = validateRequest(noteRequests.create, async ({ body }, response) => {
  const note = await notesService.create(body);
  sendCreated(response, { data: toAnswer(note), message: messages.notes.created });
});

export const loadNote = validateRequest(noteRequests.load, async ({ params }, response) => {
  const note = mustExist(await notesService.find(params.id), messages.notes.notFound);
  sendSuccess(response, { data: toAnswer(note), message: messages.notes.loaded });
});

export const changeNote = validateRequest(noteRequests.change, async ({ params, body }, response) => {
  const note = await notesService.update(params.id, body);
  sendSuccess(response, { data: toAnswer(note), message: messages.notes.updated });
});

export const deleteNote = validateRequest(noteRequests.delete, async ({ params }, response) => {
  await notesService.delete(params.id);
  sendSuccess(response, { data: null, message: messages.notes.deleted });
});
