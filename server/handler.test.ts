// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { handleSearchRequest } from './handler.js';
import { RateLimiter } from './rateLimit.js';
import { TEST_CONFIG } from './test/helpers.js';
import type { SearchProvider } from './providers/types.js';

const okProvider: SearchProvider = {
  id: 'tavily',
  disabledMessage: '',
  isEnabled: () => true,
  search: async () => ({ results: [] }),
};

const deps = { config: TEST_CONFIG, providers: [okProvider], cache: null };
const request = (path: string, init?: RequestInit) => new Request(`http://localhost${path}`, init);
const clientRequest = () =>
  request('/api/search?q=abc', { headers: { 'x-forwarded-for': '1.2.3.4, 10.0.0.1' } });

describe('handleSearchRequest', () => {
  it('returns results with long CDN caching for complete responses', async () => {
    const response = await handleSearchRequest(
      request('/api/search?q=Aggregates'),
      deps,
      new RateLimiter(10, 60_000),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toContain('s-maxage=86400');
    const body = (await response.json()) as { query: string };
    expect(body.query).toBe('aggregates');
  });

  it('rejects invalid queries', async () => {
    const response = await handleSearchRequest(request('/api/search?q=a'), deps);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: 'invalid_query' } });
  });

  it('rejects other methods', async () => {
    const response = await handleSearchRequest(
      request('/api/search?q=ab', { method: 'POST' }),
      deps,
    );
    expect(response.status).toBe(405);
  });

  it('rate limits bursts per client', async () => {
    const limiter = new RateLimiter(1, 60_000);
    expect((await handleSearchRequest(clientRequest(), deps, limiter)).status).toBe(200);
    const limited = await handleSearchRequest(clientRequest(), deps, limiter);
    expect(limited.status).toBe(429);
    expect(limited.headers.get('Retry-After')).toBe('60');
  });
});
