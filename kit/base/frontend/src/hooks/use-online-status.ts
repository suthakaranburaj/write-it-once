import { useSyncExternalStore } from 'react';

/**
 * Tracks whether the browser is online, for example to show an offline notice.
 * @words offline, internet, connection, wifi
 */
export function useOnlineStatus(): boolean {
  return useSyncExternalStore(
    followConnection,
    () => navigator.onLine,
    () => true,
  );
}

function followConnection(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}
