/**
 * Keeps small things in the browser, such as a draft, and never throws. Storage can be full, blocked or changed by the
 * user, and on the server there is none. Never keep a password or a token here.
 * @words localstorage, draft, remember, save
 */
export const safeStorage = {
  /** Gives the fallback when nothing is there or it can't be read. */
  get<T>(key: string, fallback: T): T {
    try {
      const text = window.localStorage.getItem(key);
      return text === null ? fallback : (JSON.parse(text) as T);
    } catch {
      return fallback;
    }
  },
  /** Gives false when the browser did not keep it. */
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
      // What was never kept doesn't have to go.
    }
  },
};
