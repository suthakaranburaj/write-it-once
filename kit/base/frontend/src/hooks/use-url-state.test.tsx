import { renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { useUrlState } from '@/hooks/use-url-state';

// Next.js gives the query of the address to a component, and renders it again after replaceState.
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(window.location.search) }));

const renderFilters = () => renderHook(() => useUrlState({ search: '', status: 'open' }));

beforeEach(() => {
  window.history.replaceState(null, '', '/notes?tab=mine#top');
});

it('useUrlState keeps the filters in the address and reads them back', () => {
  const { result, rerender } = renderFilters();
  expect(result.current[0]).toEqual({ search: '', status: 'open' });
  const [, change] = result.current;
  change({ search: 'milk & bread' });
  change({ status: 'done' });
  rerender();
  expect(result.current[0]).toEqual({ search: 'milk & bread', status: 'done' });
  expect(window.location.href).toContain('/notes?tab=mine&search=milk+%26+bread&status=done#top');
  expect(renderFilters().result.current[0]).toEqual({ search: 'milk & bread', status: 'done' });
});

it('leaves a value out of the address that is equal to its default', () => {
  const { result, rerender } = renderFilters();
  result.current[1]({ search: 'milk', status: '' });
  rerender();
  expect(result.current[0]).toEqual({ search: 'milk', status: '' });
  result.current[1]({ search: '', status: 'open' });
  expect(window.location.href).toMatch(/\/notes\?tab=mine#top$/);
});
