import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { downloadFile } from '@/helpers/download-file';

const clicked: { name: string; address: string }[] = [];

beforeEach(() => {
  vi.useFakeTimers();
  clicked.length = 0;
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    clicked.push({ name: this.download, address: this.href });
  });
});
afterEach(() => {
  vi.useRealTimers();
});

it('downloadFile frees the memory afterwards', async () => {
  const make = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:file-1');
  const free = vi.spyOn(URL, 'revokeObjectURL').mockReturnValue();
  downloadFile('title\nமளிகை', 'notes.csv');
  expect(clicked).toEqual([{ name: 'notes.csv', address: 'blob:file-1' }]);
  expect(await (make.mock.lastCall?.[0] as Blob).text()).toBe('title\nமளிகை');
  // Safari still reads the file after the click.
  expect(free).not.toHaveBeenCalled();
  vi.runAllTimers();
  expect(free).toHaveBeenCalledExactlyOnceWith('blob:file-1');
  expect(document.querySelector('a')).toBeNull();
});

it('takes a file that is there already', () => {
  const file = new Blob(['x'], { type: 'image/png' });
  const make = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:file-2');
  downloadFile(file, 'photo.png');
  expect(make).toHaveBeenCalledWith(file);
});
