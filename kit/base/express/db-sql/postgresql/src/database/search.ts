import type { ModelName } from '@/database/models';

/**
 * Builds the condition for a case-insensitive text search across several fields.
 * @words find, text, contains, like
 */
export function buildSearch({ text, fields }: { model: ModelName; text: string; fields: string[] }): Promise<unknown> {
  // % and _ are wildcards in PostgreSQL, so they are escaped.
  const contains = text.replace(/[\\%_]/g, '\\$&');
  return Promise.resolve({ OR: fields.map((field) => ({ [field]: { contains, mode: 'insensitive' } })) });
}
