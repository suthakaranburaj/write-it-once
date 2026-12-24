import { type Model, type SchemaOptions, trusted } from 'mongoose';
import { readFilters } from '@/database/filters';
import { newId } from '@/helpers/ids';
import type { Filters } from '@/helpers/input';
import { messages } from '@/messages';

/** A Mongoose model. Its full type differs per collection, and the database layer only needs the name. */
export type ModelName = { modelName: string };
export type StoredDocument = { _id: string } & Record<string, unknown>;
export type Condition = Record<string, unknown>;

/**
 * Every document's id is a string created by newId.
 * @words _id, uuid, schema, model
 */
export const idField = { type: String, required: true, default: newId } as const;

/**
 * Options shared by all schemas. Unknown fields are an error, and update-database.ts creates the collection and its
 * indexes.
 * @words mongoose, model, collection
 */
export const schemaOptions = {
  timestamps: true,
  versionKey: false,
  strict: 'throw',
  strictQuery: 'throw',
  autoCreate: false,
  autoIndex: false,
} as const satisfies SchemaOptions;

/**
 * Returns a model with the types the database layer works with.
 * @words mongoose, collection
 */
export function getModel(model: ModelName): Model<StoredDocument> {
  return model as unknown as Model<StoredDocument>;
}

/**
 * Returns the database name of a field. Rejects fields the model doesn't have.
 * @words column, path, safe
 */
export function getField(model: ModelName, field: string): string {
  const name = field === 'id' ? '_id' : field;
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- Mongoose's types leave out that a path can be missing
  if (!getModel(model).schema.path(name)) throw new Error(messages.database.unknownField(model.modelName, field));
  return name;
}

/**
 * Converts filters to MongoDB conditions.
 * @words filter, condition, where
 */
export function toConditions(model: ModelName, filters?: Filters): Condition[] {
  return readFilters(filters).map((condition) => {
    const field = getField(model, condition.field);
    if ('equals' in condition) return { [field]: condition.equals };
    if ('oneOf' in condition) return { [field]: trusted({ $in: condition.oneOf }) };
    const { from, to } = condition;
    return { [field]: trusted({ ...(from !== undefined && { $gte: from }), ...(to !== undefined && { $lt: to }) }) };
  });
}

/**
 * Combines conditions that must all hold. MongoDB rejects an empty $and.
 * @words and, every, filter
 */
export function matchAll(conditions: Condition[]): Condition {
  return conditions.length > 0 ? { $and: conditions } : {};
}
