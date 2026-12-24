import { useState } from 'react';

/**
 * Tracks which items of a list are selected, for example to delete several at once. Pass the ids on the page.
 * @words checkbox, select, all, bulk
 */
export function useSelection(ids: string[]) {
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const known = new Set(ids);
  const selected = [...chosen].filter((id) => known.has(id));
  // Items that left the list are deselected right away, so that they can't be deleted by accident later.
  if (selected.length < chosen.size) setChosen(new Set(selected));

  const isAllSelected = known.size > 0 && selected.length === known.size;
  const clear = (): void => {
    setChosen(new Set());
  };
  const toggle = (id: string): void => {
    setChosen((old) => (old.has(id) ? new Set([...old].filter((other) => other !== id)) : new Set([...old, id])));
  };
  const toggleAll = (): void => {
    setChosen(isAllSelected ? new Set() : known);
  };
  return {
    selected,
    isSelected: (id: string) => chosen.has(id) && known.has(id),
    toggle,
    toggleAll,
    clear,
    isAllSelected,
  };
}
