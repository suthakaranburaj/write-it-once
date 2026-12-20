import { type Model, type SchemaOptions, trusted } from 'mongoose';
import { readFilters } from '@/database/filters';
import { newId } from '@/helpers/ids';
import type { Filters } from '@/helpers/input';
import { messages } from '@/messages';

/** A Mongoose model. Its full type is different for each collection, and the database layer needs only its name. */
export type ModelName = { modelName: string };
export type StoredDocument = { _id: string } & Record<string, unknown>;
export type Condition = Record<string, unknown>;

/**
 * The id of every document is a text that newId makes.
 * @words _id, uuid, schema, model
 */
export const idField = { type: String, required: true, default: newId } as const;

/**
 * The options of every schema. A field that the schema doesn't have is an error, and update-database.ts makes the
 * collection and its indexes.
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
 * Gives a model with the types that the database layer works with.
 * @words mongoose, collection
 */
export function getModel(model: ModelName): Model<StoredDocument> {
  return model as unknown as Model<StoredDocument>;
}

/**
 * Gives the name of a field in the database. It refuses a field that the model doesn't have.
 * @words column, path, safe
 */
export function getField(model: ModelName, field: string): string {
  const name = field === 'id' ? '_id' : field;
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- Mongoose's types leave out that a path can be missing
  if (!getModel(model).schema.path(name)) throw new Error(messages.database.unknownField(model.modelName, field));
  return name;
}

/**
 * Turns filters into conditions for MongoDB.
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
 * Joins conditions that all have to be true. MongoDB doesn't take an empty list.
 * @words and, every, filter
 */
export function matchAll(conditions: Condition[]): Condition {
  return conditions.length > 0 ? { $and: conditions } : {};
}
