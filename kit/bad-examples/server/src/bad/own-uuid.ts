// expect: no-restricted-imports
import { v4 } from 'uuid';

export function makeId(): string {
  return v4();
}
