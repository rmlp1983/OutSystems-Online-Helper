import { vi } from 'vitest';
import type { ServerConfig } from '../config.js';
import type { ProviderContext } from '../providers/types.js';

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const TEST_CONFIG: ServerConfig = {
  tavilyApiKey: 'tavily-test-key',
  youtubeApiKey: 'youtube-test-key',
  providerTimeoutMs: 1000,
};

export function mockFetch(response: Response | (() => Response)) {
  return vi.fn<typeof fetch>(async () => (typeof response === 'function' ? response() : response));
}

export function providerContext(fetchFn: typeof fetch, config = TEST_CONFIG): ProviderContext {
  return { config, fetchFn, signal: new AbortController().signal };
}
