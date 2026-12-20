// expect: import/order
import { API_PREFIX } from '@/constants/addresses';
import path from 'node:path';

export const folder = path.join(API_PREFIX, 'files');
