import { expect, it } from 'vitest';
import { getListState } from '@/helpers/list-state';

it.each([
  [{ isPending: true, error: null, items: [] }, 'loading'],
  [{ isPending: false, error: new Error('x'), items: [] }, 'error'],
  [{ isPending: false, error: new Error('x'), items: [1] }, 'ready'],
  [{ isPending: false, error: null, items: [] }, 'empty'],
  [{ isPending: false, error: null, items: [1] }, 'ready'],
])('%o is %s', (list, state) => {
  expect(getListState(list)).toBe(state);
});
