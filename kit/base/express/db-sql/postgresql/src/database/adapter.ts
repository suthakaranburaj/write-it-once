import { PrismaPg } from '@prisma/adapter-pg';
import { DATABASE_WAIT_MS } from '@/constants/limits';
import { logger } from '@/helpers/logger';
import { messages } from '@/messages';

/**
 * Tells Prisma how to reach PostgreSQL.
 * @words prisma, postgres, driver, pool
 */
export function createAdapter(databaseUrl: string): PrismaPg {
  return new PrismaPg(
    {
      connectionString: databaseUrl,
      connectionTimeoutMillis: DATABASE_WAIT_MS,
      // Prisma sends and reads times without their time zone, so the connection has to work in UTC. A PostgreSQL on
      // your own PC works in the time of your country, and every time would be some hours wrong.
      // eslint-disable-next-line @typescript-eslint/no-misused-promises -- pg waits for the answer, only its types don't say so.
      onConnect: (client) => client.query("SET TIME ZONE 'UTC'"),
    },
    {
      // Without this, a connection that breaks while nobody uses it would end the server.
      onPoolError: (error) => {
        logger.warn({ err: error }, messages.database.connectionLost);
      },
    },
  );
}
