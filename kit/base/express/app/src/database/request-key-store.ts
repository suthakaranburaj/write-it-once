/** A response as it was sent, ready to be replayed. */
export type StoredAnswer = { statusCode: number; body: unknown };

/** Stores idempotency keys. Each database has its own implementation in request-keys.ts. */
export type RequestKeyStore = {
  /** Claims the key for this request, or returns what is known about the request that claimed it earlier. */
  reserve(entry: {
    key: string;
    requestHash: string;
    expiresAt: Date;
  }): Promise<'reserved' | { requestHash: string; answer: StoredAnswer | null }>;
  saveAnswer(key: string, answer: StoredAnswer): Promise<void>;
  /** Frees the key so that a corrected request can use it. */
  release(key: string): Promise<void>;
  /** Deletes expired keys and returns how many were removed. */
  deleteExpired(now: Date): Promise<number>;
};
