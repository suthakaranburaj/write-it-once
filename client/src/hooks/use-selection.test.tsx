import { act, renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import { useSelection } from '@/hooks/use-selection';

const renderSelection = (ids: string[]) =>
  renderHook((props: { ids: string[] }) => useSelection(props.ids), { initialProps: { ids } });

it('selects one, all and none', () => {
  const { result } = renderSelection(['a', 'b']);
  act(() => {
    result.current.toggle('b');
  });
  expect(result.current).toMatchObject({ selected: ['b'], isAllSelected: false });
  expect(['a', 'b'].map(result.current.isSelected)).toEqual([false, true]);
  act(() => {
    result.current.toggleAll();
  });
  expect(result.current).toMatchObject({ selected: ['a', 'b'], isAllSelected: true });
  act(() => {
    result.current.toggleAll();
  });
  expect(result.current.selected).toEqual([]);
  act(() => {
    result.current.toggle('a');
  });
  act(() => {
    result.current.toggle('a');
  });
  expect(result.current.selected).toEqual([]);
  act(() => {
    result.current.toggle('a');
  });
  act(() => {
    result.current.clear();
  });
  expect(result.current.selected).toEqual([]);
});

it('forgets a selected item that is no longer in the list', () => {
  const { result, rerender } = renderSelection(['a', 'b']);
  act(() => {
    result.current.toggleAll();
  });
  rerender({ ids: ['b', 'c'] });
  expect(result.current).toMatchObject({ selected: ['b'], isAllSelected: false });
  rerender({ ids: ['a', 'b', 'c'] });
  expect(result.current.selected).toEqual(['b']);
});

it('has nothing selected in an empty list, and copes with an id that is there twice', () => {
  expect(renderSelection([]).result.current).toMatchObject({ selected: [], isAllSelected: false });
  const { result } = renderSelection(['a', 'a']);
  act(() => {
    result.current.toggleAll();
  });
  expect(result.current).toMatchObject({ selected: ['a'], isAllSelected: true });
});
