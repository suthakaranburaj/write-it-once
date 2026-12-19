import { TIME_ZONE } from '@/constants/region';
import { type DayTotal, fillDays } from '@/database/days';
import { Prisma } from '@/database/generated/client';
import { getColumn, getTable, type ModelName, toSqlConditions } from '@/database/models';
import { getDatabase } from '@/database/transaction';
import type { Filters } from '@/helpers/input';

type DayOptions = {
  model: ModelName;
  dateField: string;
  from: Date;
  to: Date;
  valueField?: string;
  timeZone?: string;
  filters?: Filters;
};

/**
 * Counts the records of each day, or adds up valueField. Days without a record have 0, and `to` is not part of the
 * range. In a table whose rows can come back, add the filter { deletedAt: null }.
 * @words sum, chart, report, statistics, daily
 */
export async function getTotalsByDay(options: DayOptions): Promise<DayTotal[]> {
  const { model, dateField, from, to, valueField, timeZone = TIME_ZONE, filters } = options;
  const date = getColumn(model, dateField);
  const total = valueField === undefined ? Prisma.sql`COUNT(*)` : Prisma.sql`SUM(${getColumn(model, valueField)})`;
  const conditions = [Prisma.sql`${date} >= ${from}`, Prisma.sql`${date} < ${to}`, ...toSqlConditions(model, filters)];
  const rows = await getDatabase().$queryRaw<{ day: string; total: unknown }[]>`
    SELECT to_char(${date} AT TIME ZONE ${timeZone}, 'YYYY-MM-DD') AS day, ${total} AS total
    FROM ${getTable(model)}
    WHERE ${Prisma.join(conditions, ' AND ')}
    GROUP BY 1`;
  const totals = rows.map((row) => ({ day: row.day, total: Number(row.total) }));
  return fillDays(totals, { from, to, timeZone });
}
