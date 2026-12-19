import { closeDatabase, connectDatabase } from '@/database/connection';
import { StartError } from '@/helpers/errors';
import { messages } from '@/messages';

/** Prisma's code for a table that doesn't exist. MongoDB makes a collection by itself. */
const NO_TABLE = 'P2021';

/**
 * Opens the database, runs a script and closes the database again. A problem that the student can solve is shown as one
 * plain line.
 */
export async function runScript(work: () => Promise<void>): Promise<void> {
  try {
    await connectDatabase().catch((error: unknown) => {
      if (error instanceof StartError) throw error;
      // Prisma writes the reason into the last line of its text.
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
