import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { messages } from '@/messages/messages';

const onLeave = vi.fn();
const ask = vi.fn<(question?: string) => boolean>();

function TestPage({ hasChanges }: { hasChanges: boolean }) {
  useUnsavedChanges(hasChanges);
  const stay = (event: { preventDefault(): void }) => {
    event.preventDefault();
    onLeave();
  };
  return (
    <>
      <a href="/other" onClick={stay}>
        Other page
      </a>
      <a href="/other" target="_blank" rel="noreferrer" onClick={stay}>
        New tab
      </a>
      <a href="#part" onClick={stay}>
        Same page
      </a>
    </>
  );
}

const closeTab = () => !fireEvent(window, new Event('beforeunload', { cancelable: true }));
const click = (name: string) => fireEvent.click(screen.getByText(name));

beforeEach(() => {
  vi.stubGlobal('confirm', ask);
});

it('asks before leaving only while there are changes', () => {
  const { rerender, unmount } = render(<TestPage hasChanges={false} />);
  expect(closeTab()).toBe(false);
  rerender(<TestPage hasChanges />);
  expect(closeTab()).toBe(true);
  rerender(<TestPage hasChanges={false} />);
  expect(closeTab()).toBe(false);
  rerender(<TestPage hasChanges />);
  unmount();
  expect(closeTab()).toBe(false);
});

it('also asks for a link to another page, which Next.js opens without leaving the tab', () => {
  render(<TestPage hasChanges />);
  ask.mockReturnValueOnce(false);
  click('Other page');
  expect(ask).toHaveBeenCalledExactlyOnceWith(messages.common.leavePage);
  expect(onLeave).not.toHaveBeenCalled();
  ask.mockReturnValueOnce(true);
  click('Other page');
  expect(onLeave).toHaveBeenCalledTimes(1);
  // The user has already confirmed, so the browser doesn't ask again.
  expect(closeTab()).toBe(false);
});

it.each(['New tab', 'Same page'])('does not ask when the page stays open: %s', (name) => {
  render(<TestPage hasChanges />);
  click(name);
  expect(ask).not.toHaveBeenCalled();
  expect(onLeave).toHaveBeenCalledTimes(1);
});
