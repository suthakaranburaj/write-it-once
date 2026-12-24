import { TIME_ZONE } from '@/constants/region';
import { type DayOptions, type DayTotal, fillDays } from '@/database/days';
import { getField, getModel, matchAll, type ModelName, toConditions } from '@/database/models';

/**
 * Counts the records per day, or sums up valueField. Days without records get 0, and `to` is exclusive. For collections
 * with soft delete, add the filter { deletedAt: null }.
 * @words sum, chart, report, statistics, daily
 */
export async function getTotalsByDay(options: DayOptions<ModelName>): Promise<DayTotal[]> {
  const { model, dateField, from, to, valueField, timeZone = TIME_ZONE, filters } = options;
  const date = `$${getField(model, dateField)}`;
  const value = valueField === undefined ? 1 : `$${getField(model, valueField)}`;
  const conditions = toConditions(model, { [dateField]: { from, to } });
  const totals = await getModel(model).aggregate<DayTotal>([
    { $match: matchAll([...conditions, ...toConditions(model, filters)]) },
    { $group: { _id: { $dateToString: { date, format: '%Y-%m-%d', timezone: timeZone } }, total: { $sum: value } } },
    { $project: { _id: 0, day: '$_id', total: 1 } },
  ]);
  return fillDays(totals, { from, to, timeZone });
}
