import { isUndefined, omitBy } from 'es-toolkit';
import { trusted } from 'mongoose';
import { buildCursorPage, readCursor } from '@/database/cursor';
import { toAppError } from '@/database/errors';
import {
  type Condition,
  getField,
  getModel,
  matchAll,
  type ModelName,
  type StoredDocument,
  toConditions,
} from '@/database/models';
import { buildSearch } from '@/database/search';
import { withTransaction } from '@/database/transaction';
import type { BaseService, ListOptions } from '@/database/types';
import { createUpsert } from '@/database/upsert';
import { AppError } from '@/helpers/errors';
import type { Filters, Sort } from '@/helpers/input';
import { messages } from '@/messages';

type ServiceOptions = {
  model: ModelName;
  messages: { notFound: string; alreadyExists: string };
  /** The fields that `search` looks into. */
  searchFields?: string[];
  /** Only for a collection with deletedAt: softDelete hides a document, and restore brings it back. */
  canRestore?: boolean;
};

/**
 * Makes the usual database work for one collection: create, createMany, find, list, update, delete, count, exists,
 * upsert, softDelete and restore. Put your own methods beside it: { ...createBaseService(...), markAsPaid }.
 * @words crud, save, load, change, remove
 */
export function createBaseService<TRecord extends { id: string }, TCreate extends object, TUpdate extends object>(
  options: ServiceOptions,
): BaseService<TRecord, TCreate, TUpdate> {
  const { findBy, ...reading } = createReading<TRecord>(options);
  const writing = createWriting<TRecord, TCreate>(options);
  return {
    ...reading,
    ...writing,
    ...createRestoring<TRecord>(options),
    upsert: createUpsert({ findBy, create: writing.create, update: writing.update }),
  };
}

function createReading<TRecord extends { id: string }>({ model, searchFields = [], canRestore }: ServiceOptions) {
  const visible = canRestore ? [{ deletedAt: null }] : [];
  const findFirst = async (conditions: Condition[]) => {
    const found = await getModel(model)
      .findOne(matchAll([...conditions, ...visible]))
      .lean();
    return found && toRecord<TRecord>(found);
  };

  const list = async ({ limit, sort, cursor, filters, search }: ListOptions) => {
    const field = getSortField(model, sort.field);
    const conditions = [...visible, ...toConditions(model, filters)];
    if (cursor !== undefined) conditions.push(startAfter(cursor, sort, field));
    if (search) conditions.push((await buildSearch({ model, text: search, fields: searchFields })) as Condition);
    const found = await getModel(model)
      .find(matchAll(conditions))
      .sort({ [field]: sort.direction, _id: sort.direction })
      .limit(limit + 1)
      .lean();
    return buildCursorPage(found.map(toRecord<TRecord>), { limit, sort });
  };

  return {
    list,
    findBy: (match: Partial<TRecord>) =>
      findFirst(
        Object.entries(match).map(([field, value]: [string, unknown]) => ({ [getField(model, field)]: value })),
      ),
    find: (id: string) => findFirst([{ _id: id }]),
    count: (filters?: Filters) =>
      getModel(model).countDocuments(matchAll([...visible, ...toConditions(model, filters)])),
    exists: async (filters: Filters) => (await findFirst(toConditions(model, filters))) !== null,
  };
}

function createWriting<TRecord, TCreate extends object>(options: ServiceOptions) {
  const { model, messages: texts, canRestore } = options;
  const visible = canRestore ? { deletedAt: null } : {};
  return {
    create: async (values: TCreate) => {
      const saved = await changeData(texts, () => getModel(model).create(toDocument(values)));
      return toRecord<TRecord>(saved.toObject());
    },
    createMany: async (values: TCreate[]) => {
      const documents = values.map(toDocument);
      await changeData(texts, () => withTransaction(() => getModel(model).insertMany(documents)));
      return documents.length;
    },
    update: (id: string, changes: object) =>
      changeOne<TRecord>(options, { where: { _id: id, ...visible }, changes: omitBy(changes, isUndefined) }),
    delete: async (id: string) => {
      const { deletedCount } = await getModel(model).deleteOne({ _id: id });
      if (deletedCount === 0) throw AppError.notFound(texts.notFound);
    },
  };
}

function createRestoring<TRecord>(options: ServiceOptions) {
  const setDeletedAt = (id: string, deletedAt: Date | null) => {
    if (!options.canRestore) throw new Error(messages.database.cannotRestore(options.model.modelName));
    const where = { _id: id, deletedAt: deletedAt ? null : trusted({ $ne: null }) };
    return changeOne<TRecord>(options, { where, changes: { deletedAt } });
  };
  return {
    softDelete: async (id: string) => {
      await setDeletedAt(id, new Date());
    },
    restore: async (id: string) => setDeletedAt(id, null),
  };
}

async function changeOne<TRecord>(
  { model, messages: texts }: ServiceOptions,
  { where, changes }: { where: Condition; changes: object },
): Promise<TRecord> {
  const options = { returnDocument: 'after', runValidators: true } as const;
  const changed = await changeData(texts, () =>
    getModel(model).findOneAndUpdate(where, { $set: changes }, options).lean(),
  );
  if (!changed) throw AppError.notFound(texts.notFound);
  return toRecord<TRecord>(changed);
}

/** Changes data, and turns "already exists" into the text of this collection. */
async function changeData<T>(texts: ServiceOptions['messages'], work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw toAppError(error, texts);
  }
}

/** MongoDB calls the id of a document _id, and the rest of the code calls it id. */
function toDocument(values: object): Record<string, unknown> {
  const { id, ...fields } = values as Record<string, unknown>;
  return { ...fields, ...(id !== undefined && { _id: id }) };
}

// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- the caller names the type of its own records
function toRecord<TRecord>({ _id, ...fields }: StoredDocument): TRecord {
  return { id: _id, ...fields } as TRecord;
}

/** Continues behind the last document of the page before. The id decides between documents with the same value. */
function startAfter(cursor: string, sort: Sort, field: string): Condition {
  const { value, id } = readCursor(cursor, sort);
  const after = (border: unknown) => trusted(sort.direction === 'asc' ? { $gt: border } : { $lt: border });
  return { $or: [{ [field]: after(value) }, { [field]: value, _id: after(id) }] };
}

/** An empty value has no place in a sort order, and documents would get lost between two pages. */
function getSortField(model: ModelName, field: string): string {
  const name = getField(model, field);
  const { schema } = getModel(model);
  const isNeverEmpty = schema.requiredPaths().includes(name) || ['createdAt', 'updatedAt'].includes(name);
  if (!isNeverEmpty) throw new Error(messages.database.sortByEmptyField(field));
  return name;
}
