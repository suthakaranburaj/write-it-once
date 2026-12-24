/**
 * Wraps localStorage for small values, such as a draft, and never throws. Storage can be full, blocked or edited by the
 * user, and it doesn't exist on the server. Never keep a password or a token here.
 * @words localstorage, draft, remember, save
 */
export const safeStorage = {
  /** Returns the fallback if nothing is stored or the value can't be read. */
  get<T>(key: string, fallback: T): T {
    try {
      const text = window.localStorage.getItem(key);
      return text === null ? fallback : (JSON.parse(text) as T);
    } catch {
      return fallback;
    }
  },
  /** Returns false if the browser didn't store the value. */
  set(key: string, value: unknown): boolean {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
  remove(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // If storage isn't available, there is nothing to remove.
    }
  },
};
