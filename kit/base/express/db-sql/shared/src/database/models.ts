import { getDatabaseClient } from '@/database/connection';
import { readFilters } from '@/database/filters';
import { Prisma } from '@/database/generated/client';
import { getDatabase } from '@/database/transaction';
import type { Filters } from '@/helpers/input';
import { messages } from '@/messages';

export type ModelName = Prisma.ModelName;

type Where = { where: object };
/** What every Prisma model can do. Prisma's own types are different for each model. */
type Model = {
  create(options: { data: object }): Promise<unknown>;
  createMany(options: { data: object[] }): Promise<{ count: number }>;
  findFirst(options: Where & { select?: object }): Promise<unknown>;
  findMany(options: Where & { orderBy: object[]; take: number }): Promise<unknown[]>;
  update(options: Where & { data: object }): Promise<unknown>;
  delete(options: Where): Promise<unknown>;
  count(options: Where): Promise<number>;
  groupBy(options: Where & { by: string[]; _count: true; orderBy: object }): Promise<Record<string, unknown>[]>;
};
type ModelDescription = { dbName: string | null; fields: { name: string; kind: string; dbName?: string }[] };

/**
 * Gives a Prisma model by its name.
 * @words prisma, table, delegate
 */
export function getModel(model: ModelName): Model {
  const name = `${model.charAt(0).toLowerCase()}${model.slice(1)}`;
  return getDatabase()[name as keyof Prisma.TransactionClient] as unknown as Model;
}

/**
 * Turns filters into conditions for Prisma's `where`.
 * @words filter, condition, prisma
 */
export function toWhere(filters?: Filters): object[] {
  return readFilters(filters).map((condition) => {
    const { field } = condition;
    if ('equals' in condition) return { [field]: condition.equals };
    if ('oneOf' in condition) return { [field]: { in: condition.oneOf } };
    return { [field]: { gte: condition.from, lt: condition.to } };
  });
}

/**
 * Gives the name of a table, for a raw query.
 * @words sql, raw, table
 */
export function getTable(model: ModelName): Prisma.Sql {
  return quoteName(describeModel(model).dbName ?? model);
}

/**
 * Gives the name of a column, for a raw query. It refuses a field that the model doesn't have.
 * @words sql, raw, column, safe
 */
export function getColumn(model: ModelName, field: string): Prisma.Sql {
  const found = describeModel(model).fields.find(({ name, kind }) => name === field && kind !== 'object');
  if (!found) throw new Error(messages.database.unknownField(model, field));
  return quoteName(found.dbName ?? found.name);
}

/**
 * Says whether a field has a fixed list of values.
 * @words enum, status, field
 */
export function isEnum(model: ModelName, field: string): boolean {
  return describeModel(model).fields.some(({ name, kind }) => name === field && kind === 'enum');
}

/**
 * Turns filters into conditions for a raw query.
 * @words sql, raw, filter, where
 */
export function toSqlConditions(model: ModelName, filters?: Filters): Prisma.Sql[] {
  return readFilters(filters).flatMap((condition) => {
    const column = getColumn(model, condition.field);
    if ('equals' in condition) {
      return condition.equals === null ? Prisma.sql`${column} IS NULL` : Prisma.sql`${column} = ${condition.equals}`;
    }
    if ('oneOf' in condition) {
      const { oneOf } = condition;
      return oneOf.length > 0 ? Prisma.sql`${column} IN (${Prisma.join(oneOf)})` : Prisma.sql`1 = 0`;
    }
    const { from, to } = condition;
    return [
      ...(from === undefined ? [] : [Prisma.sql`${column} >= ${from}`]),
      ...(to === undefined ? [] : [Prisma.sql`${column} < ${to}`]),
    ];
  });
}

/** Prisma has no public way to ask for the names in the database, so this reads its own description of the models. */
function describeModel(model: ModelName): ModelDescription {
  const client = getDatabaseClient() as unknown as { _runtimeDataModel: { models: Record<string, ModelDescription> } };
  const description = client._runtimeDataModel.models[model];
  if (!description) throw new Error(messages.database.unknownField(model, '*'));
  return description;
}

function quoteName(name: string): Prisma.Sql {
  return Prisma.raw(`"${name.replaceAll('"', '""')}"`);
}
