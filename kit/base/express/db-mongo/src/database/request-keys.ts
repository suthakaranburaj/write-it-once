import { model, Schema, trusted } from 'mongoose';
import { isDuplicate } from '@/database/errors';
import { schemaOptions } from '@/database/models';
import type { RequestKeyStore } from '@/database/request-key-store';

const requestKeySchema = new Schema(
  {
    /** The idempotency key itself. */
    _id: { type: String, required: true },
    requestHash: { type: String, required: true },
    statusCode: { type: Number, default: null },
    answerJson: { type: String, default: null },
    expiresAt: { type: Date, required: true },
  },
  { ...schemaOptions, collection: 'request_keys' },
);
// A TTL index: MongoDB deletes each document once it has expired.
requestKeySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const RequestKeyModel = model('RequestKey', requestKeySchema);

/**
 * Stores idempotency keys together with their responses.
 * @words idempotency, repeat, double, twice
 */
export const requestKeys: RequestKeyStore = {
  reserve: async ({ key, requestHash, expiresAt }) => {
    await RequestKeyModel.deleteOne({ _id: key, expiresAt: trusted({ $lte: new Date() }) });
    try {
      await RequestKeyModel.create({ _id: key, requestHash, expiresAt });
      return 'reserved';
    } catch (error) {
      if (!isDuplicate(error)) throw error;
    }
    const taken = await RequestKeyModel.findById(key).lean();
    // Released at this very moment, so the next attempt gets it.
    if (!taken) return { requestHash, answer: null };
    const { statusCode, answerJson } = taken;
    if (typeof statusCode !== 'number' || typeof answerJson !== 'string')
      return { requestHash: taken.requestHash, answer: null };
    return { requestHash: taken.requestHash, answer: { statusCode, body: JSON.parse(answerJson) as unknown } };
  },
  saveAnswer: async (key, { statusCode, body }) => {
    await RequestKeyModel.updateOne({ _id: key }, { $set: { statusCode, answerJson: JSON.stringify(body) } });
  },
  release: async (key) => {
    await RequestKeyModel.deleteOne({ _id: key });
  },
  deleteExpired: async (now) => {
    const { deletedCount } = await RequestKeyModel.deleteMany({ expiresAt: trusted({ $lte: now }) });
    return deletedCount;
  },
};
