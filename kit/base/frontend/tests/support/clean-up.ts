import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

// The default of one second is too short for a slow or busy machine.
configure({ asyncUtilTimeout: 10_000 });

// Unmounts the component of each test, so that the next one starts with an empty page.
afterEach(cleanup);
