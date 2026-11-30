/**
 * Shared helpers for the server tests. Providers receive `fetch` through
 * `ProviderContext.fetchFn`, so tests inject `mockFetch` and never call real
 * APIs. This file is test-only and is never imported by production code.
 */
import { vi } from 'vitest';
import type { ServerConfig } from '../config.js';
import type { ProviderContext } from '../providers/types.js';

/** Builds a JSON `Response`, like an upstream API reply. */
export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Config with fake Tavily and YouTube keys (both enabled) and no Stack Exchange key. */
export const TEST_CONFIG: ServerConfig = {
  tavilyApiKey: 'tavily-test-key',
  youtubeApiKey: 'youtube-test-key',
  providerTimeoutMs: 1000,
};

/**
 * A `vi.fn` stand-in for `fetch` that resolves with the given response.
 * Pass a factory to get a fresh `Response` per call (a body can be read only
 * once). Inspect requests through `.mock.calls`.
 */
export function mockFetch(response: Response | (() => Response)) {
  return vi.fn<typeof fetch>(async () => (typeof response === 'function' ? response() : response));
}

/** Builds a `ProviderContext` with the injected fetch and a signal that never aborts. */
export function providerContext(fetchFn: typeof fetch, config = TEST_CONFIG): ProviderContext {
  return { config, fetchFn, signal: new AbortController().signal };
}
