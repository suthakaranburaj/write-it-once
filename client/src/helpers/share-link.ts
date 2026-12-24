/**
 * Opens the share window of the phone or computer. Where there is none, it copies the link. Without https a browser
 * allows neither, and then it gives failed, so show the link itself.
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
