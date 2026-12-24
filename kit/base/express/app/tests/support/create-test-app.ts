import request from 'supertest';
import type TestAgent from 'supertest/lib/agent.js';
import { createApp } from '@/app';
import { API_PREFIX } from '@/constants/addresses';

/**
 * Returns an app that tests can send requests to. Every path is prefixed with /api/v1.
 * @words supertest, request, api, server
 */
export function createTestApp(options?: Parameters<typeof createApp>[0]): TestAgent {
  const agent = request.agent(createApp(options));
  for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
    const send = agent[method].bind(agent);
    agent[method] = (path) => send(`${API_PREFIX}${path}`);
  }
  return agent;
}
