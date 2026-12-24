import { beforeEach, expect, it, vi } from 'vitest';
import { safeStorage } from '@/helpers/safe-storage';

beforeEach(() => {
  window.localStorage.clear();
});

it('stores and removes a value', () => {
  expect(safeStorage.set('draft', { title: 'Milk' })).toBe(true);
  expect(safeStorage.get('draft', null)).toEqual({ title: 'Milk' });
  safeStorage.remove('draft');
  expect(safeStorage.get('draft', 'nothing')).toBe('nothing');
});

it('returns the fallback when storage is blocked or contains broken data', () => {
  window.localStorage.setItem('draft', '{"title":');
  expect(safeStorage.get('draft', 'nothing')).toBe('nothing');
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('The operation is insecure.', 'SecurityError');
  });
  expect(safeStorage.get('draft', 'nothing')).toBe('nothing');
  expect(safeStorage.set('draft', 1)).toBe(false);
  expect(() => {
    safeStorage.remove('draft');
  }).not.toThrow();
});

it('returns the fallback on the server, where there is no browser', () => {
  vi.stubGlobal('window', undefined);
  expect(safeStorage.get('draft', 'nothing')).toBe('nothing');
  expect(safeStorage.set('draft', 1)).toBe(false);
});
