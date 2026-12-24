/** An answer as it was sent, ready to be sent again. */
export type StoredAnswer = { statusCode: number; body: unknown };

/** The keys of requests that may arrive twice. Each database has its own version in request-keys.ts. */
export type RequestKeyStore = {
  /** Takes the key for this request, or says what is known about the request that took it before. */
  reserve(entry: {
    key: string;
    requestHash: string;
    expiresAt: Date;
  }): Promise<'reserved' | { requestHash: string; answer: StoredAnswer | null }>;
  saveAnswer(key: string, answer: StoredAnswer): Promise<void>;
  /** Gives the key back, so that a corrected request can use it. */
  release(key: string): Promise<void>;
  /** Deletes the keys that are too old, and gives their number. */
  deleteExpired(now: Date): Promise<number>;
};
