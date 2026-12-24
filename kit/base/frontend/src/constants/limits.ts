/** How long a request may take before the page gives up. */
export const REQUEST_WAIT_MS = 20_000;
/** How often a request is retried when there was no response or the server had a problem. */
export const MAX_REPEATS = 2;
/** The same input within this time counts as a double click, not as a second order. */
export const DOUBLE_CLICK_MS = 500;
/** How long a search waits after the last keystroke. */
export const SEARCH_WAIT_MS = 300;
/** How long a downloaded file stays in memory. Safari still reads it after the click. */
export const DOWNLOAD_START_MS = 10_000;
