import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Takes the component of a test off the page, so that the next test starts with an empty one.
afterEach(cleanup);
