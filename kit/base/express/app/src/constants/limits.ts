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

/** How long open requests and work in the background may go on after the server is told to stop. */
export const STOP_WAIT_MS = 10_000;
/** How often a server that stops closes the connections that nobody uses any more. */
export const IDLE_CHECK_MS = 100;
export const CLOSE_DATABASE_WAIT_MS = 2000;

/** How many names makeUniqueSlug tries before it takes a random ending. */
export const SLUG_TRIES = 20;
export const CODE_LENGTH = 4;
/** How long another service may take to answer. */
export const FETCH_WAIT_MS = 10_000;

/** How long a request waits for a connection to the database, and how long one transaction may take. */
export const DATABASE_WAIT_MS = 10_000;
/** The pause before the next try when the first connection to MongoDB fails. */
export const DATABASE_RETRY_MS = 1000;
/** How long the health check waits for the database. */
export const PING_WAIT_MS = 3000;

/** The header Idempotency-Key: its longest value, how long its answer is kept, and how long a repeated request waits. */
export const MAX_REQUEST_KEY_LENGTH = 100;
export const REQUEST_KEY_HOURS = 24;
export const REQUEST_KEY_WAIT_MS = 5000;
export const REQUEST_KEY_CHECK_MS = 100;
