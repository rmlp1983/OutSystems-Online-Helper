// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import type { SearchResponse, SearchResult, SourceId } from '../shared/search.js';
import { TtlCache } from './cache.js';
import { ProviderError } from './errors.js';
import type { SearchProvider } from './providers/types.js';
import { searchAll } from './searchService.js';
import { TEST_CONFIG } from './test/helpers.js';

function result(source: SourceId, url: string): SearchResult {
  return { id: url, title: url, url, snippet: '', category: 'articles', source, site: '' };
}

function provider(id: SourceId, search: SearchProvider['search'], enabled = true): SearchProvider {
  return { id, disabledMessage: `${id} disabled`, isEnabled: () => enabled, search };
}

const baseDeps = {
  config: TEST_CONFIG,
  fetchFn: vi.fn<typeof fetch>(),
  cache: null,
  now: () => new Date('2026-01-01T00:00:00Z'),
};

describe('searchAll', () => {
  it('merges results, removes duplicate URLs and keeps the first answer', async () => {
    const response = await searchAll('q', {
      ...baseDeps,
      providers: [
        provider('tavily', async () => ({
          answer: 'Summary',
          results: [result('tavily', 'https://a.com/x'), result('tavily', 'https://b.com/')],
        })),
        provider('stackexchange', async () => ({
          results: [
            result('stackexchange', 'https://www.a.com/x/'),
            result('stackexchange', 'https://c.com'),
          ],
        })),
      ],
    });

    expect(response.answer).toBe('Summary');
    expect(response.results.map((r) => r.url)).toEqual([
      'https://a.com/x',
      'https://b.com/',
      'https://c.com',
    ]);
    expect(response.generatedAt).toBe('2026-01-01T00:00:00.000Z');
  });

  it('reports failing and disabled providers without failing the search', async () => {
    const response = await searchAll('q', {
      ...baseDeps,
      providers: [
        provider('tavily', async () => {
          throw new ProviderError('rate_limited', 'quota');
        }),
        provider('youtube', async () => ({ results: [] }), false),
        provider('stackexchange', async () => ({
          results: [result('stackexchange', 'https://c.com')],
        })),
      ],
    });

    expect(response.sources).toEqual({
      tavily: { state: 'rate_limited', message: 'quota' },
      youtube: { state: 'disabled', message: 'youtube disabled' },
      stackexchange: { state: 'ok' },
    });
    expect(response.results).toHaveLength(1);
  });

  it('does not leak unexpected error details', async () => {
    const response = await searchAll('q', {
      ...baseDeps,
      providers: [
        provider('tavily', async () => {
          throw new Error('secret upstream detail');
        }),
      ],
    });
    expect(response.sources.tavily?.message).not.toContain('secret');
  });

  it('caches complete responses only', async () => {
    const cache = new TtlCache<SearchResponse>(10);
    const ok = vi.fn<SearchProvider['search']>(async () => ({ results: [] }));
    const deps = { ...baseDeps, cache, providers: [provider('tavily', ok)] };

    await searchAll('q', deps);
    await searchAll('q', deps);
    expect(ok).toHaveBeenCalledTimes(1);

    const failing = vi.fn<SearchProvider['search']>(async () => {
      throw new Error('boom');
    });
    const failingDeps = { ...baseDeps, cache, providers: [provider('tavily', failing)] };
    await searchAll('other', failingDeps);
    await searchAll('other', failingDeps);
    expect(failing).toHaveBeenCalledTimes(2);
  });
});

describe('TtlCache', () => {
  it('expires entries and evicts the least recently used', () => {
    let now = 0;
    const cache = new TtlCache<number>(2, () => now);
    cache.set('a', 1, 100);
    cache.set('b', 2, 100);
    cache.get('a');
    cache.set('c', 3, 100);
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')).toBe(1);
    now = 101;
    expect(cache.get('a')).toBeUndefined();
  });
});
