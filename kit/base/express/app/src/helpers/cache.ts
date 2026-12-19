export type Cache<T> = {
  get(key: string): T | undefined;
  set(key: string, value: T): void;
  delete(key: string): void;
  clear(): void;
  getOrLoad(key: string, load: () => Promise<T>): Promise<T>;
};

/**
 * Keeps values in memory for a short time. They are gone after a restart, and every server has its own.
 * getOrLoad loads a missing value, only once when many ask at the same time.
 * @words memory, remember, speed, ttl
 */
export function createCache<T>({ maxAgeMs, maxEntries }: { maxAgeMs: number; maxEntries: number }): Cache<T> {
  const entries = new Map<string, { value: T; expiresAt: number }>();
  const loading = new Map<string, Promise<T>>();

  const get = (key: string): T | undefined => {
    const entry = entries.get(key);
    if (entry && entry.expiresAt > Date.now()) return entry.value;
    entries.delete(key);
    return undefined;
  };
  const set = (key: string, value: T): void => {
    entries.delete(key); // so that a new value also counts as the newest one
    entries.set(key, { value, expiresAt: Date.now() + maxAgeMs });
    const [oldest] = entries.keys();
    if (entries.size > maxEntries && oldest !== undefined) entries.delete(oldest);
  };
  const loadOnce = async (key: string, load: () => Promise<T>): Promise<T> => {
    const job = load();
    loading.set(key, job);
    try {
      const value = await job;
      // When the key was deleted in the meantime, this value is already old.
      if (loading.get(key) === job) set(key, value);
      return value;
    } finally {
      if (loading.get(key) === job) loading.delete(key);
    }
  };

  return {
    get,
    set,
    delete: (key) => {
      entries.delete(key);
      loading.delete(key);
    },
    clear: () => {
      entries.clear();
      loading.clear();
    },
    getOrLoad: async (key, load) => get(key) ?? loading.get(key) ?? loadOnce(key, load),
  };
}
