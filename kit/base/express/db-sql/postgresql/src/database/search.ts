import type { ModelName } from '@/database/models';

/**
 * Builds the condition that finds a text in any of the fields, in small or capital letters.
 * @words find, text, contains, like
 */
export function buildSearch({ text, fields }: { model: ModelName; text: string; fields: string[] }): Promise<unknown> {
  // PostgreSQL reads % and _ as "anything", so they get a \ in front.
  const contains = text.replace(/[\\%_]/g, '\\$&');
  return Promise.resolve({ OR: fields.map((field) => ({ [field]: { contains, mode: 'insensitive' } })) });
}
