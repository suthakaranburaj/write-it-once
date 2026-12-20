import { act, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { useOnlineStatus } from '@/hooks/use-online-status';

it('follows the connection', () => {
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  const { result } = renderHook(useOnlineStatus);
  expect(result.current).toBe(true);
  act(() => {
    online.mockReturnValue(false);
    window.dispatchEvent(new Event('offline'));
  });
  expect(result.current).toBe(false);
  act(() => {
    online.mockReturnValue(true);
    window.dispatchEvent(new Event('online'));
  });
  expect(result.current).toBe(true);
});

it('starts with online on the server', () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  const TestPage = () => (useOnlineStatus() ? 'online' : 'offline');
  expect(renderToString(<TestPage />)).toBe('online');
});
