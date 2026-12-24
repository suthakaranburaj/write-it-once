/**
 * Opens the system's share dialog, or copies the link where there is none. Without https browsers allow neither, and
 * the result is "failed": show the link itself in that case.
 * @words share, copy, whatsapp, clipboard, link
 */
export async function shareLink({ title, url = '' }: { title: string; url?: string }) {
  const address = new URL(url, window.location.href).href;
  if ('share' in navigator) {
    try {
      await navigator.share({ title, url: address });
      return 'shared';
    } catch (error) {
      const isClosedByUser = error instanceof DOMException && error.name === 'AbortError';
      if (isClosedByUser) return 'failed';
    }
  }
  try {
    await navigator.clipboard.writeText(address);
    return 'copied';
  } catch {
    return 'failed';
  }
}
