import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { text } from 'node:stream/consumers';
import { setTimeout as wait } from 'node:timers/promises';
import { HTTP_STATUS } from '@/constants/http-status';

type Answer = { status?: number; body?: unknown; text?: string; delayMs?: number; headers?: Record<string, string> };
type Call = { method: string; path: string; body: unknown };

/**
 * Starts a small real server on this computer that stands in for another service, and remembers every call.
 * @words fake, external, api, stub
 */
export async function mockService(
  answer: Answer,
): Promise<{ url: string; calls: Call[]; stop(): Promise<void> }> {
  const calls: Call[] = [];
  const answerCall = async (call: Call, sent: Promise<string>) => {
    call.body = JSON.parse((await sent) || 'null') as unknown;
    calls.push(call);
    await wait(answer.delayMs ?? 0);
  };
  const server = createServer((request, response) => {
    const call = { method: request.method ?? '', path: request.url ?? '', body: null };
    void answerCall(call, text(request)).then(() => {
      response.writeHead(answer.status ?? HTTP_STATUS.ok, { 'content-type': 'application/json', ...answer.headers });
      response.end(answer.text ?? JSON.stringify(answer.body ?? null));
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    calls,
    stop: async () => {
      server.close();
      server.closeAllConnections();
      await once(server, 'close');
    },
  };
}
