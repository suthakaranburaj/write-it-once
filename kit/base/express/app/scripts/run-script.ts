import { closeDatabase } from '@/database/connection';
import { StartError } from '@/helpers/errors';

/** Runs a script and closes the database after it. A problem that the student can solve is shown as one plain line. */
export async function runScript(work: () => Promise<void>): Promise<void> {
  try {
    await work();
  } catch (error) {
    if (!(error instanceof StartError)) throw error;
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await closeDatabase();
  }
}
