// expect: no-restricted-syntax
import { getDatabaseClient } from '@/database/connection';

export function findByTitle(title: string): Promise<unknown> {
  return getDatabaseClient().$queryRawUnsafe(`SELECT * FROM notes WHERE title = '${title}'`);
}
