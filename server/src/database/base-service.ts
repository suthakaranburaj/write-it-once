import { buildCursorPage, readCursor } from '@/database/cursor';
import { isMissingRow, toAppError } from '@/database/errors';
import { Prisma } from '@/database/generated/client';
import { getModel, isEnum, type ModelName, toWhere } from '@/database/models';
import { buildSearch } from '@/database/search';
import { withTransaction } from '@/database/transaction';
import type { BaseService, ListOptions } from '@/database/types';
import { createUpsert } from '@/database/upsert';
import { AppError } from '@/helpers/errors';
import { newId } from '@/helpers/ids';
import type { Filters, Sort } from '@/helpers/input';
import { messages } from '@/messages';

type ServiceOptions = {
  model: ModelName;
  messages: { notFound: string; alreadyExists: string };
  /** The fields that `search` covers. */
  searchFields?: string[];
  /** Only for tables with deleted_at: softDelete hides a row, and restore brings it back. */
  canRestore?: boolean;
};

/**
 * Creates the standard data access for a table: create, createMany, find, list, update, delete, count, exists, upsert,
 * softDelete and restore. Add your own methods next to it: { ...createBaseService(...), markAsPaid }.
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
  const sortedFields = new Set<string>();
  const findBy = async (match: object) =>
    (await getModel(model).findFirst({ where: { AND: [match, ...visible] } })) as TRecord | null;

  const list = async ({ limit, sort, cursor, filters, search }: ListOptions) => {
    if (!sortedFields.has(sort.field)) await checkSortField(model, sort.field);
    sortedFields.add(sort.field);
    const conditions: object[] = [...visible, ...toWhere(filters)];
    if (cursor !== undefined) conditions.push(startAfter(cursor, sort));
    if (search) conditions.push((await buildSearch({ model, text: search, fields: searchFields })) as object);
    const rows = await getModel(model).findMany({
      where: { AND: conditions },
      orderBy: [{ [sort.field]: sort.direction }, { id: sort.direction }],
      take: limit + 1,
    });
    return buildCursorPage(rows as TRecord[], { limit, sort });
  };

  return {
    findBy,
    list,
    find: (id: string) => findBy({ id }),
    count: (filters?: Filters) => getModel(model).count({ where: { AND: [...visible, ...toWhere(filters)] } }),
    exists: async (filters: Filters) => (await findBy({ AND: toWhere(filters) })) !== null,
  };
}

function createWriting<TRecord, TCreate extends object>({ model, messages: texts, canRestore }: ServiceOptions) {
  const visible = canRestore ? { deletedAt: null } : {};
  return {
    create: (values: TCreate) =>
      changeRow(texts, () => getModel(model).create({ data: { id: newId(), ...values } })) as Promise<TRecord>,
    createMany: async (values: TCreate[]) => {
      const data = values.map((value) => ({ id: newId(), ...value }));
      const { count } = await changeRow(texts, () => withTransaction(() => getModel(model).createMany({ data })));
      return count;
    },
    update: (id: string, changes: object) =>
      changeRow(texts, () => getModel(model).update({ where: { id, ...visible }, data: changes })) as Promise<TRecord>,
    delete: async (id: string) => {
      await changeRow(texts, () => getModel(model).delete({ where: { id } }));
    },
  };
}

function createRestoring<TRecord>({ model, messages: texts, canRestore = false }: ServiceOptions) {
  const setDeletedAt = async (id: string, deletedAt: Date | null) => {
    if (!canRestore) throw new Error(messages.database.cannotRestore(model));
    const where = { id, deletedAt: deletedAt ? null : { not: null } };
    return (await changeRow(texts, () => getModel(model).update({ where, data: { deletedAt } }))) as TRecord;
  };
  return {
    softDelete: async (id: string) => {
      await setDeletedAt(id, new Date());
    },
    restore: (id: string) => setDeletedAt(id, null),
  };
}

/** Runs a write and maps "not found" and "already exists" to this table's messages. */
async function changeRow<T>(texts: ServiceOptions['messages'], work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw isMissingRow(error) ? AppError.notFound(texts.notFound) : toAppError(error, texts);
  }
}

/** Continues after the last row of the previous page. The id breaks ties between equal values. */
function startAfter(cursor: string, sort: Sort): object {
  const { value, id } = readCursor(cursor, sort);
  const isAfter = sort.direction === 'asc' ? 'gt' : 'lt';
  const sameValue = { [sort.field]: value, id: { [isAfter]: id } };
  if (typeof value !== 'boolean') return { OR: [{ [sort.field]: { [isAfter]: value } }, sameValue] };
  // false sorts before true, and Prisma can't compare booleans with gt or lt.
  const hasMore = value === (sort.direction === 'desc');
  return hasMore ? { OR: [{ [sort.field]: !value }, sameValue] } : sameValue;
}

/**
 * Rows without a value would get lost between two pages, and Prisma can't compare enums, so neither can be sorted by.
 */
async function checkSortField(model: ModelName, field: string): Promise<void> {
  if (isEnum(model, field)) throw new Error(messages.database.sortByEnum(field));
  try {
    await getModel(model).findFirst({ where: { [field]: null }, select: { id: true } });
  } catch (error) {
    // Prisma rejects a null filter on a required field without querying the database, so this field is fine.
    if (error instanceof Prisma.PrismaClientValidationError) return;
    throw error;
  }
  throw new Error(messages.database.sortByEmptyField(field));
}
