// expect: no-restricted-syntax
import { getDatabaseClient } from '@/database/connection';

export function saveShare(id: string, points: number): Promise<number> {
  return getDatabaseClient().$executeRaw`UPDATE notes SET share = ${points}.0 / 3 WHERE id = ${id}`;
}
