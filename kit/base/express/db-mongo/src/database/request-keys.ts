import { model, Schema, trusted } from 'mongoose';
import { isDuplicate } from '@/database/errors';
import { schemaOptions } from '@/database/models';
import type { RequestKeyStore } from '@/database/request-key-store';

const requestKeySchema = new Schema(
  {
    /** The key itself. */
    _id: { type: String, required: true },
    requestHash: { type: String, required: true },
    statusCode: { type: Number, default: null },
    answerJson: { type: String, default: null },
    expiresAt: { type: Date, required: true },
  },
  { ...schemaOptions, collection: 'request_keys' },
);
// MongoDB deletes a document by itself when its time has come.
requestKeySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const RequestKeyModel = model('RequestKey', requestKeySchema);

/**
 * Keeps the keys of requests that may arrive twice, with their answers.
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
    // Given back in this very moment: the next try gets it.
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
