import { TIME_ZONE } from '@/constants/region';
import { type DayOptions, type DayTotal, fillDays } from '@/database/days';
import { Prisma } from '@/database/generated/client';
import { getColumn, getTable, type ModelName, toSqlConditions } from '@/database/models';
import { getDatabase } from '@/database/transaction';

/**
 * Counts the records per day, or sums up valueField. Days without records get 0, and `to` is exclusive. For tables with
 * soft delete, add the filter { deletedAt: null }.
 * @words sum, chart, report, statistics, daily
 */
export async function getTotalsByDay(options: DayOptions<ModelName>): Promise<DayTotal[]> {
  const { model, dateField, from, to, valueField, timeZone = TIME_ZONE, filters } = options;
  const date = getColumn(model, dateField);
  const total = valueField === undefined ? Prisma.sql`COUNT(*)` : Prisma.sql`SUM(${getColumn(model, valueField)})`;
  const conditions = [Prisma.sql`${date} >= ${from}`, Prisma.sql`${date} < ${to}`, ...toSqlConditions(model, filters)];
  // Without the first conversion, a column created without @db.Timestamptz would be shifted in the wrong direction.
  const rows = await getDatabase().$queryRaw<{ day: string; total: unknown }[]>`
    SELECT to_char(${date}::timestamptz AT TIME ZONE ${timeZone}, 'YYYY-MM-DD') AS day, ${total} AS total
    FROM ${getTable(model)}
    WHERE ${Prisma.join(conditions, ' AND ')}
    GROUP BY 1`;
  const totals = rows.map((row) => ({ day: row.day, total: Number(row.total) }));
  return fillDays(totals, { from, to, timeZone });
}
