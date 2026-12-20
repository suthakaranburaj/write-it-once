import { useEffect } from 'react';
import { messages } from '@/messages/messages';

/**
 * Asks the user before they close the tab, reload or click a link while something is not saved. It does not see
 * router.push and the back button.
 * @words leave, warn, form, close, lose
 */
export function useUnsavedChanges(hasChanges: boolean): void {
  useEffect(() => {
    if (!hasChanges) return undefined;
    let isAllowed = false;
    const askAtClose = (event: BeforeUnloadEvent) => {
      if (!isAllowed) event.preventDefault();
    };
    // Next.js shows another page without leaving the tab, so the browser itself doesn't ask.
    const askAtLink = (event: MouseEvent) => {
      if (!opensOtherPage(event)) return;
      isAllowed = window.confirm(messages.common.leavePage);
      if (isAllowed) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener('beforeunload', askAtClose);
    window.addEventListener('click', askAtLink, { capture: true });
    return () => {
      window.removeEventListener('beforeunload', askAtClose);
      window.removeEventListener('click', askAtLink, { capture: true });
    };
  }, [hasChanges]);
}

function opensOtherPage(event: MouseEvent): boolean {
  const link = event.target instanceof Element ? event.target.closest('a') : null;
  if (!link?.href || link.target === '_blank' || link.hasAttribute('download')) return false;
  if (event.ctrlKey || event.metaKey || event.shiftKey) return false;
  return link.origin === window.location.origin && link.pathname !== window.location.pathname;
}
