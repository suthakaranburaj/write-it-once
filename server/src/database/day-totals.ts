import { TIME_ZONE } from '@/constants/region';
import { type DayOptions, type DayTotal, fillDays } from '@/database/days';
import { Prisma } from '@/database/generated/client';
import { getColumn, getTable, type ModelName, toSqlConditions } from '@/database/models';
import { getDatabase } from '@/database/transaction';
import { toIsoDate } from '@/helpers/time';

// SQLite knows no time zones. Every zone starts its days at a full quarter of an hour, so the database adds up
// quarters, and the code puts them into days.
const QUARTER_SECONDS = 900;

/**
 * Counts the records of each day, or adds up valueField. Days without a record have 0, and `to` is not part of the
 * range. In a table whose rows can come back, add the filter { deletedAt: null }.
 * @words sum, chart, report, statistics, daily
 */
export async function getTotalsByDay(options: DayOptions<ModelName>): Promise<DayTotal[]> {
  const { model, dateField, from, to, valueField, timeZone = TIME_ZONE, filters } = options;
  const date = getColumn(model, dateField);
  const total = valueField === undefined ? Prisma.sql`COUNT(*)` : Prisma.sql`SUM(${getColumn(model, valueField)})`;
  const conditions = [Prisma.sql`${date} >= ${from}`, Prisma.sql`${date} < ${to}`, ...toSqlConditions(model, filters)];
  const rows = await getDatabase().$queryRaw<{ quarter: unknown; total: unknown }[]>`
    SELECT floor(unixepoch(${date}) / ${Prisma.raw(`${QUARTER_SECONDS}.0`)}) AS quarter, ${total} AS total
    FROM ${getTable(model)}
    WHERE ${Prisma.join(conditions, ' AND ')}
    GROUP BY 1`;

  const totals = new Map<string, number>();
  for (const row of rows) {
    const day = toIsoDate(new Date(Number(row.quarter) * QUARTER_SECONDS * 1000), timeZone);
    totals.set(day, (totals.get(day) ?? 0) + Number(row.total));
  }
  const days = [...totals].map(([day, sum]) => ({ day, total: sum }));
  return fillDays(days, { from, to, timeZone });
}
