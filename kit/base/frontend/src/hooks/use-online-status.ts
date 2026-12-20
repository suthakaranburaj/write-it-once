import { useSyncExternalStore } from 'react';

/**
 * Says whether the browser has a connection, for showing a note when it is gone.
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
