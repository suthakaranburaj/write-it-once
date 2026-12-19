import { getField, getModel, matchAll, type ModelName, toConditions } from '@/database/models';
import type { Filters } from '@/helpers/input';

type Count = { value: string | number | boolean | null; count: number };

/**
 * Counts the records for each value of a field, for example how many are paid and how many are open.
 * In a collection whose documents can come back, add the filter { deletedAt: null }.
 * @words group, number, status, statistics, chart
 */
export async function getCountsBy(options: { model: ModelName; field: string; filters?: Filters }): Promise<Count[]> {
  const { model, field, filters } = options;
  const counts = await getModel(model).aggregate<Count>([
    { $match: matchAll(toConditions(model, filters)) },
    { $group: { _id: { $ifNull: [`$${getField(model, field)}`, null] }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, value: '$_id', count: 1 } },
  ]);
  // MongoDB puts an empty value first, the other databases last.
  return [...counts.filter(({ value }) => value !== null), ...counts.filter(({ value }) => value === null)];
}
