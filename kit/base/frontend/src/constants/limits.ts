/** How long a request may take before the page gives up. */
export const REQUEST_WAIT_MS = 20_000;
/** How often a request is sent again when no answer came or the server had a problem. */
export const MAX_REPEATS = 2;
/** The same input again within this time is a double click and not a second order. */
export const DOUBLE_CLICK_MS = 500;
/** How long a search waits after the last key. */
export const SEARCH_WAIT_MS = 300;
/** How long a downloaded file stays in memory. Safari still reads it after the click. */
export const DOWNLOAD_START_MS = 10_000;
