// expect: no-restricted-imports
import { pingDatabase } from '@/database/connection';

export async function isReady(): Promise<boolean> {
  return pingDatabase();
}
