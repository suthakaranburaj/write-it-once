import { getModel, type ModelName, toWhere } from '@/database/models';
import type { Filters } from '@/helpers/input';

type Count = { value: string | number | boolean | null; count: number };

/**
 * Counts the records for each value of a field, for example how many are paid and how many are open.
 * In a table whose rows can come back, add the filter { deletedAt: null }.
 * @words group, number, status, statistics, chart
 */
export async function getCountsBy(options: { model: ModelName; field: string; filters?: Filters }): Promise<Count[]> {
  const { model, field, filters } = options;
  const groups = await getModel(model).groupBy({
    by: [field],
    _count: true,
    where: { AND: toWhere(filters) },
    orderBy: { [field]: 'asc' },
  });
  const counts = groups.map((group) => ({ value: group[field], count: group._count }) as Count);
  // Databases disagree about the place of an empty value, so it always comes last.
  return [...counts.filter(({ value }) => value !== null), ...counts.filter(({ value }) => value === null)];
}
