import { Prisma } from '@/database/generated/client';
import { getColumn, getTable, type ModelName } from '@/database/models';
import { getDatabase } from '@/database/transaction';

// shortcut: a search for text with % or _ covers at most the 900 newest matches, because a query is limited to 999
// parameters. Switch to PostgreSQL when a project outgrows this.
const MAX_HITS = 900;

/**
 * Builds the condition for a text search across several fields. Case is only ignored for A to Z.
 * @words find, text, contains, like
 */
export async function buildSearch(options: { model: ModelName; text: string; fields: string[] }): Promise<unknown> {
  const { model, text, fields } = options;
  if (!/[%_]/.test(text)) return { OR: fields.map((field) => ({ [field]: { contains: text } })) };
  // SQLite treats % and _ as wildcards, and Prisma can't escape them, so this looks up the matching ids first.
  const hits = fields.map((field) => Prisma.sql`instr(lower(${getColumn(model, field)}), lower(${text})) > 0`);
  if (hits.length === 0) return { OR: [] };
  const id = getColumn(model, 'id');
  const rows = await getDatabase().$queryRaw<{ id: string }[]>`
    SELECT ${id} AS id FROM ${getTable(model)} WHERE ${Prisma.join(hits, ' OR ')} ORDER BY ${id} DESC LIMIT ${MAX_HITS}`;
  return { id: { in: rows.map((row) => row.id) } };
}
