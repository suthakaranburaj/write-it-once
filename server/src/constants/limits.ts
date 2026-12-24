/** Largest request body. Express counts 1 KB as 1024 bytes. */
export const BODY_LIMIT_KB = 100;
/**
 * Per IP address. All visitors of the website share the frontend's address, so a low limit would lock out a whole
 * class.
 */
export const REQUESTS_PER_MINUTE = 600;

export const DEFAULT_LIST_LIMIT = 20;
export const MAX_LIST_LIMIT = 100;
export const MAX_SEARCH_LENGTH = 100;

export const RANDOM_TOKEN_BYTES = 32;
/** How many levels of a nested object a log line shows. */
export const LOG_DEPTH = 6;

/** How long open requests and background work may take to finish once the server is told to stop. */
export const STOP_WAIT_MS = 10_000;
/** How often a stopping server closes idle connections. */
export const IDLE_CHECK_MS = 100;
export const CLOSE_DATABASE_WAIT_MS = 2000;

/** How many numbered slugs makeUniqueSlug tries before it falls back to a random suffix. */
export const SLUG_TRIES = 20;
export const CODE_LENGTH = 4;
/** How long another service may take to respond. */
export const FETCH_WAIT_MS = 10_000;

/** How long a request waits for a database connection, and how long a transaction may run. */
export const DATABASE_WAIT_MS = 10_000;
/** How long the health check waits for the database. */
export const PING_WAIT_MS = 3000;

/**
 * Limits for the Idempotency-Key header: the longest key, how long its response is kept, and how long a repeated
 * request waits for the first one.
 */
export const MAX_REQUEST_KEY_LENGTH = 100;
export const REQUEST_KEY_HOURS = 24;
export const REQUEST_KEY_WAIT_MS = 5000;
export const REQUEST_KEY_CHECK_MS = 100;
