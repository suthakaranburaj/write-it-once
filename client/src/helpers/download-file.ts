import { DOWNLOAD_START_MS } from '@/constants/limits';

/**
 * Saves a text or a file from the page in the user's download folder.
 * @words save, export, csv, file
 */
export function downloadFile(content: Blob | string, fileName: string): void {
  const blob = typeof content === 'string' ? new Blob([content], { type: 'text/plain;charset=utf-8' }) : content;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(link.href);
  }, DOWNLOAD_START_MS);
}
