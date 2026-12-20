import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

// How long waitFor waits. The usual second is too short for a slow or busy computer.
configure({ asyncUtilTimeout: 10_000 });

// Takes the component of a test off the page, so that the next test starts with an empty one.
afterEach(cleanup);
