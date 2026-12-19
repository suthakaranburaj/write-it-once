/** The largest request body. Express reads 1 KB as 1024 bytes. */
export const BODY_LIMIT_KB = 100;
/** For each address. All visitors of the website share the address of the frontend, so a low number would block a whole class. */
export const REQUESTS_PER_MINUTE = 600;

export const DEFAULT_LIST_LIMIT = 20;
export const MAX_LIST_LIMIT = 100;
export const MAX_SEARCH_LENGTH = 100;

export const RANDOM_TOKEN_BYTES = 32;
/** How deep a log line shows an object inside another one. */
export const LOG_DEPTH = 6;
