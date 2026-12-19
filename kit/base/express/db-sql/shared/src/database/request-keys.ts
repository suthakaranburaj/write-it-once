import { getDatabaseClient } from '@/database/connection';
import { isDuplicate } from '@/database/errors';
import type { RequestKeyStore, StoredAnswer } from '@/database/request-key-store';

/**
 * Keeps the keys of requests that may arrive twice, with their answers.
 * @words idempotency, repeat, double, twice
 */
export const requestKeys: RequestKeyStore = {
  reserve: async ({ key, requestHash, expiresAt }) => {
    const { requestKey } = getDatabaseClient();
    await requestKey.deleteMany({ where: { key, expiresAt: { lte: new Date() } } });
    try {
      await requestKey.create({ data: { key, requestHash, expiresAt } });
      return 'reserved';
    } catch (error) {
      if (!isDuplicate(error)) throw error;
    }
    const taken = await requestKey.findUnique({ where: { key } });
    // Given back in this very moment: the next try gets it.
    if (!taken) return { requestHash, answer: null };
    const { statusCode, answerJson } = taken;
    const answer: StoredAnswer | null =
      statusCode === null || answerJson === null ? null : { statusCode, body: JSON.parse(answerJson) as unknown };
    return { requestHash: taken.requestHash, answer };
  },
  saveAnswer: async (key, { statusCode, body }) => {
    await getDatabaseClient().requestKey.update({
      where: { key },
      data: { statusCode, answerJson: JSON.stringify(body) },
    });
  },
  release: async (key) => {
    await getDatabaseClient().requestKey.deleteMany({ where: { key } });
  },
  deleteExpired: async (now) => {
    const { count } = await getDatabaseClient().requestKey.deleteMany({ where: { expiresAt: { lte: now } } });
    return count;
  },
};
