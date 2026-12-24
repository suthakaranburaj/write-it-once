import { PrismaPg } from '@prisma/adapter-pg';
import { DATABASE_WAIT_MS } from '@/constants/limits';
import { logger } from '@/helpers/logger';
import { messages } from '@/messages';

/**
 * Creates the Prisma driver adapter for PostgreSQL.
 * @words prisma, postgres, driver, pool
 */
export function createAdapter(databaseUrl: string): PrismaPg {
  return new PrismaPg(
    {
      connectionString: databaseUrl,
      connectionTimeoutMillis: DATABASE_WAIT_MS,
      // Prisma sends and reads times without a time zone, so the connection has to use UTC. A local PostgreSQL uses the
      // machine's time zone, which would shift every time by some hours.
      // eslint-disable-next-line @typescript-eslint/no-misused-promises -- pg awaits the result, only its types don't say so.
      onConnect: (client) => client.query("SET TIME ZONE 'UTC'"),
    },
    {
      // Without this handler, an idle connection that breaks would crash the server.
      onPoolError: (error) => {
        logger.warn({ err: error }, messages.database.connectionLost);
      },
    },
  );
}
