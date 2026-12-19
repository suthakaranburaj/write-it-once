import { escapeRegExp } from 'es-toolkit';
import { trusted } from 'mongoose';
import { getField, type ModelName } from '@/database/models';

/**
 * Builds the condition that finds a text in any of the fields, in small or capital letters.
 * @words find, text, contains, regex
 */
export function buildSearch(options: { model: ModelName; text: string; fields: string[] }): Promise<unknown> {
  const { model, text, fields } = options;
  if (fields.length === 0) return Promise.resolve({ _id: trusted({ $in: [] }) });
  const contains = trusted({ $regex: escapeRegExp(text), $options: 'i' });
  return Promise.resolve({ $or: fields.map((field) => ({ [getField(model, field)]: contains })) });
}
