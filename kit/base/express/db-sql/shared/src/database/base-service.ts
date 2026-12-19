import { buildCursorPage, readCursor } from '@/database/cursor';
import { isMissingRow, toAppError } from '@/database/errors';
import { Prisma } from '@/database/generated/client';
import { getModel, type ModelName, toWhere } from '@/database/models';
import { buildSearch } from '@/database/search';
import { withTransaction } from '@/database/transaction';
import type { BaseService, ListOptions } from '@/database/types';
import { HTTP_STATUS } from '@/constants/http-status';
import { AppError } from '@/helpers/errors';
import { newId } from '@/helpers/ids';
import type { Filters, Sort } from '@/helpers/input';
import { messages } from '@/messages';

type ServiceOptions = {
  model: ModelName;
  messages: { notFound: string; alreadyExists: string };
  /** The fields that `search` looks into. */
  searchFields?: string[];
  /** Only for a table with deleted_at: softDelete hides a row, and restore brings it back. */
  canRestore?: boolean;
};

/**
 * Makes the usual database work for one table. Put your own methods beside it: { ...createBaseService(...), markAsPaid }.
 * @words crud, create, find, list, update, delete
 */
export function createBaseService<TRecord extends { id: string }, TCreate extends object, TUpdate extends object>(
  options: ServiceOptions,
): BaseService<TRecord, TCreate, TUpdate> {
  const { findBy, ...reading } = createReading<TRecord>(options);
  const writing = createWriting<TRecord, TCreate, TUpdate>(options);
  return {
    ...reading,
    ...writing,
    ...createRestoring<TRecord>(options),
    upsert: async ({ match, create, update }) => {
      const change = async () => {
        const existing = await findBy(match);
        return existing && writing.update(existing.id, update);
      };
      const changed = await change();
      if (changed) return changed;
      try {
        return await writing.create(create);
      } catch (error) {
        // Somebody else may have created it in the meantime.
        const isTaken = error instanceof AppError && error.statusCode === HTTP_STATUS.conflict;
        const changedNow = isTaken ? await change() : null;
        if (!changedNow) throw error;
        return changedNow;
      }
    },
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

function createWriting<TRecord, TCreate extends object, TUpdate extends object>({ model, messages: texts, canRestore }: ServiceOptions) {
  const visible = canRestore ? { deletedAt: null } : {};
  return {
    create: (values: TCreate) =>
      changeRow(texts, () => getModel(model).create({ data: { id: newId(), ...values } })) as Promise<TRecord>,
    createMany: async (values: TCreate[]) => {
      const data = values.map((value) => ({ id: newId(), ...value }));
      const { count } = await changeRow(texts, () => withTransaction(() => getModel(model).createMany({ data })));
      return count;
    },
    update: (id: string, changes: TUpdate) =>
      changeRow(texts, () =>
        getModel(model).update({ where: { id, ...visible }, data: changes }),
      ) as Promise<TRecord>,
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

/** Changes rows, and turns "not found" and "already exists" into the texts of this table. */
async function changeRow<T>(texts: ServiceOptions['messages'], work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw isMissingRow(error) ? AppError.notFound(texts.notFound) : toAppError(error, texts);
  }
}

/** Continues behind the last row of the page before. The id decides between rows with the same value. */
function startAfter(cursor: string, sort: Sort): object {
  const { value, id } = readCursor(cursor, sort);
  const isAfter = sort.direction === 'asc' ? 'gt' : 'lt';
  const sameValue = { [sort.field]: value, id: { [isAfter]: id } };
  if (typeof value !== 'boolean') return { OR: [{ [sort.field]: { [isAfter]: value } }, sameValue] };
  // false comes before true, and Prisma can't compare the two.
  const hasMore = value === (sort.direction === 'desc');
  return hasMore ? { OR: [{ [sort.field]: !value }, sameValue] } : sameValue;
}

/** An empty value has no place in a sort order, and rows would get lost between two pages. */
async function checkSortField(model: ModelName, field: string): Promise<void> {
  try {
    await getModel(model).findFirst({ where: { [field]: null }, select: { id: true } });
  } catch (error) {
    // Prisma refuses to look for an empty value in a field that is never empty, without asking the database.
    if (error instanceof Prisma.PrismaClientValidationError) return;
    throw error;
  }
  throw new Error(messages.database.sortByEmptyField(field));
}
