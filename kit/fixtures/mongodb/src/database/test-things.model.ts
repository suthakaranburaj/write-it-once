// Only for testing the kit: a collection whose documents can come back, and that has a number to add up.
import { model, Schema } from 'mongoose';
import { idField, schemaOptions } from '@/database/models';

const thingSchema = new Schema(
  {
    _id: idField,
    name: { type: String, required: true },
    amount: { type: Number, default: 0 },
    deletedAt: { type: Date, default: null },
  },
  { ...schemaOptions, collection: 'test_things' },
);
// The name has to be unique only among the documents that are not deleted.
thingSchema.index({ name: 1 }, { unique: true, partialFilterExpression: { deletedAt: null } });

/**
 * A collection only for the tests of the kit.
 * @words test, things
 */
export const ThingModel = model('TestThing', thingSchema);
