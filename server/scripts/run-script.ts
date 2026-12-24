import { closeDatabase, connectDatabase } from '@/database/connection';
import { StartError } from '@/helpers/errors';
import { messages } from '@/messages';

/** Prisma's error code for a missing table. MongoDB creates collections on demand, so it has no equivalent. */
const NO_TABLE = 'P2021';

/**
 * Opens the database, runs a script and closes the database again. Errors the user can fix are printed as a single line
 * instead of a stack trace.
 */
export async function runScript(work: () => Promise<void>): Promise<void> {
  try {
    await connectDatabase().catch((error: unknown) => {
      if (error instanceof StartError) throw error;
      // Prisma puts the actual reason on the last line of its error message.
      const reason = (error as Error).message.trim().split('\n').at(-1) ?? '';
      throw new StartError(messages.database.cannotConnect(reason));
    });
    await work();
  } catch (error) {
    const isNotUpdated = (error as { code?: unknown }).code === NO_TABLE;
    if (!isNotUpdated && !(error instanceof StartError)) throw error;
    console.error(isNotUpdated ? messages.database.notUpdated : (error as Error).message);
    process.exitCode = 1;
  } finally {
    await closeDatabase();
  }
}
