import { beforeEach, expect, it, vi } from 'vitest';
import { shareLink } from '@/helpers/share-link';

const share = vi.fn<(data: ShareData) => Promise<void>>();
const writeText = vi.fn<(text: string) => Promise<void>>();

beforeEach(() => {
  share.mockResolvedValue();
  writeText.mockResolvedValue();
});

it('opens the share window of the phone, with the whole address', async () => {
  vi.stubGlobal('navigator', { share, clipboard: { writeText } });
  expect(await shareLink({ title: 'Notes', url: '/notes/1' })).toBe('shared');
  expect(share).toHaveBeenCalledWith({ title: 'Notes', url: new URL('/notes/1', window.location.href).href });
  expect(writeText).not.toHaveBeenCalled();
});

it('shareLink copies when the browser cannot share, and gives failed when it can do neither', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  expect(await shareLink({ title: 'Notes' })).toBe('copied');
  expect(writeText).toHaveBeenCalledWith(window.location.href);
  vi.stubGlobal('navigator', {});
  expect(await shareLink({ title: 'Notes' })).toBe('failed');
});

it('copies when the browser refuses to share this', async () => {
  share.mockRejectedValue(new DOMException('Not now.', 'NotAllowedError'));
  vi.stubGlobal('navigator', { share, clipboard: { writeText } });
  expect(await shareLink({ title: 'Notes' })).toBe('copied');
});

it('gives failed and no error when the user closes the share window', async () => {
  share.mockRejectedValue(new DOMException('Closed.', 'AbortError'));
  vi.stubGlobal('navigator', { share, clipboard: { writeText } });
  expect(await shareLink({ title: 'Notes' })).toBe('failed');
  expect(writeText).not.toHaveBeenCalled();
});
