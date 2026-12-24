import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createCache } from '@/helpers/cache';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

it('keeps a value until its time is over', () => {
  const cache = createCache<number>({ maxAgeMs: 1000, maxEntries: 10 });
  cache.set('a', 1);
  vi.advanceTimersByTime(999);
  expect(cache.get('a')).toBe(1);
  vi.advanceTimersByTime(1);
  expect(cache.get('a')).toBeUndefined();
});

it('delete and clear remove values', () => {
  const cache = createCache<number>({ maxAgeMs: 1000, maxEntries: 10 });
  for (const key of ['a', 'b', 'c']) cache.set(key, 1);
  cache.delete('a');
  expect([cache.get('a'), cache.get('b')]).toEqual([undefined, 1]);
  cache.clear();
  expect(cache.get('b')).toBeUndefined();
});

it('drops the oldest entry over maxEntries', () => {
  const cache = createCache<number>({ maxAgeMs: 1000, maxEntries: 2 });
  cache.set('a', 1);
  cache.set('b', 2);
  cache.set('a', 3);
  cache.set('c', 4);
  expect([cache.get('a'), cache.get('b'), cache.get('c')]).toEqual([3, undefined, 4]);
});

it('loads once when two ask at the same time', async () => {
  const cache = createCache<number>({ maxAgeMs: 1000, maxEntries: 2 });
  const load = vi.fn(() => Promise.resolve(5));
  expect(await Promise.all([cache.getOrLoad('a', load), cache.getOrLoad('a', load)])).toEqual([5, 5]);
  expect(await cache.getOrLoad('a', load)).toBe(5);
  expect(load).toHaveBeenCalledTimes(1);
});

it('does not keep a failed load', async () => {
  const cache = createCache<number>({ maxAgeMs: 1000, maxEntries: 2 });
  await expect(cache.getOrLoad('a', () => Promise.reject(new Error('off')))).rejects.toThrow('off');
  expect(await cache.getOrLoad('a', () => Promise.resolve(6))).toBe(6);
});

it('does not keep a value that was deleted while it was loading', async () => {
  const cache = createCache<number>({ maxAgeMs: 1000, maxEntries: 2 });
  let finish: (value: number) => void = () => undefined;
  const loading = cache.getOrLoad('a', () => new Promise((resolve) => (finish = resolve)));
  cache.delete('a');
  finish(1);
  expect(await loading).toBe(1);
  expect(cache.get('a')).toBeUndefined();
});
