import { Prisma } from '@/database/generated/client';
import { getColumn, getTable, type ModelName } from '@/database/models';
import { getDatabase } from '@/database/transaction';

// shortcut: a text with % or _ finds the newest 900 records at most, because one query takes no more than 999 values.
// A bigger project changes to PostgreSQL.
const MAX_HITS = 900;

/**
 * Builds the condition that finds a text in any of the fields. Small and capital letters are the same only for A to Z.
 * @words find, text, contains, like
 */
export async function buildSearch(options: { model: ModelName; text: string; fields: string[] }): Promise<unknown> {
  const { model, text, fields } = options;
  if (!/[%_]/.test(text)) return { OR: fields.map((field) => ({ [field]: { contains: text } })) };
  // SQLite reads % and _ as "anything", and Prisma can't tell it not to. So this looks for the ids first.
  const hits = fields.map((field) => Prisma.sql`instr(lower(${getColumn(model, field)}), lower(${text})) > 0`);
  if (hits.length === 0) return { OR: [] };
  const id = getColumn(model, 'id');
  const rows = await getDatabase().$queryRaw<{ id: string }[]>`
    SELECT ${id} AS id FROM ${getTable(model)} WHERE ${Prisma.join(hits, ' OR ')} ORDER BY ${id} DESC LIMIT ${MAX_HITS}`;
  return { id: { in: rows.map((row) => row.id) } };
}
