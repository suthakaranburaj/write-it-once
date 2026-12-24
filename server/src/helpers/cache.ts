export type Cache<T> = {
  get(key: string): T | undefined;
  set(key: string, value: T): void;
  delete(key: string): void;
  clear(): void;
  getOrLoad(key: string, load: () => Promise<T>): Promise<T>;
};

/**
 * Creates a short-lived in-memory cache. It is lost on restart, and each server process has its own. getOrLoad loads a
 * missing value once, even if several callers ask at the same time.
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
    entries.delete(key); // so that an updated value also moves to the end of the eviction order
    entries.set(key, { value, expiresAt: Date.now() + maxAgeMs });
    const [oldest] = entries.keys();
    if (entries.size > maxEntries && oldest !== undefined) entries.delete(oldest);
  };
  const loadOnce = async (key: string, load: () => Promise<T>): Promise<T> => {
    const job = load();
    loading.set(key, job);
    try {
      const value = await job;
      // If the key was deleted while loading, this value is already stale.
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
