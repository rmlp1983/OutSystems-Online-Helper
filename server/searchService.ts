/**
 * Search orchestration: fans a normalised query out to every enabled provider
 * in parallel, merges and de-duplicates the results, records a status per
 * source and caches complete responses in memory.
 *
 * Called by `server/handler.ts`. All collaborators (config, fetch, providers,
 * cache, clock) are injectable through `SearchDependencies`, so tests never
 * touch the network or real time.
 */
import type { SearchResponse, SearchResult, SourceId, SourceStatus } from '../shared/search.js';
import { TtlCache } from './cache.js';
import { getConfig, type ServerConfig } from './config.js';
import { ProviderError } from './errors.js';
import { stackExchangeProvider } from './providers/stackExchange.js';
import { tavilyProvider } from './providers/tavily.js';
import type { ProviderOutput, SearchProvider } from './providers/types.js';
import { youtubeProvider } from './providers/youtube.js';

/**
 * Providers used in production. The order matters: results are merged in
 * this order, so when two sources return the same URL the earlier one wins,
 * and the first provider that returns an `answer` supplies the quick answer.
 */
export const DEFAULT_PROVIDERS: readonly SearchProvider[] = [
  tavilyProvider,
  stackExchangeProvider,
  youtubeProvider,
];

/** Everything `searchAll` depends on; any subset can be overridden. */
export interface SearchDependencies {
  /** API keys and timeouts. */
  config: ServerConfig;
  /** `fetch` passed to providers; replaced by a mock in tests. */
  fetchFn: typeof fetch;
  /** Providers to query. */
  providers: readonly SearchProvider[];
  /** In-memory response cache, or `null` to disable caching. */
  cache: TtlCache<SearchResponse> | null;
  /** Clock for `generatedAt`. */
  now: () => Date;
}

/** In-memory TTL: 1 hour. The CDN keeps complete responses much longer (see handler.ts). */
const CACHE_TTL_MS = 60 * 60 * 1000;
/** One cache per warm function instance, shared by all requests it serves. */
const sharedCache = new TtlCache<SearchResponse>(200);

/** Production dependencies. Config is read per call so it reflects the current environment. */
function defaultDependencies(): SearchDependencies {
  return {
    config: getConfig(),
    // Wrapped so the global `fetch` is looked up at call time and is never
    // invoked with a foreign `this` (some runtimes throw "Illegal invocation").
    fetchFn: (input, init) => fetch(input, init),
    providers: DEFAULT_PROVIDERS,
    cache: sharedCache,
    now: () => new Date(),
  };
}

/**
 * True when every configured source answered, so the response is safe to cache long.
 * `disabled` counts as complete: a missing API key won't fix itself on retry.
 */
export function isCompleteResponse(response: SearchResponse): boolean {
  return Object.values(response.sources).every(
    (status) => status.state === 'ok' || status.state === 'disabled',
  );
}

/**
 * De-duplication key for a URL: ignores the hash, a leading `www.`, a
 * trailing slash and letter case, so the same page found by two sources is
 * shown once. Falls back to the raw string for unparseable URLs.
 */
function urlKey(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.hash = '';
    return `${parsed.hostname.replace(/^www\./, '')}${parsed.pathname.replace(/\/$/, '')}${parsed.search}`.toLowerCase();
  } catch {
    return url;
  }
}

/**
 * Converts a provider failure into a user-facing source status.
 * `ProviderError` messages are already safe to show. Anything else gets a
 * generic message, so unexpected upstream details (which could include URLs
 * or response text) never reach the client.
 */
function toStatus(provider: SearchProvider, error: unknown): SourceStatus {
  if (error instanceof ProviderError) return { state: error.state, message: error.message };
  // `AbortSignal.timeout` rejects with a TimeoutError (AbortError in some runtimes).
  if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
    return { state: 'error', message: `${provider.id} took too long to respond.` };
  }
  return { state: 'error', message: `${provider.id} is temporarily unavailable.` };
}

/**
 * Queries every enabled provider in parallel. One failing provider never fails
 * the whole search: its status is reported and the other results are returned.
 * Expects an already validated, normalised query.
 *
 * The normalised query doubles as the cache key, so equivalent questions
 * share one entry. Only complete responses are cached: caching a partial one
 * would hide a source for the whole TTL after a single transient failure.
 *
 * @param query Validated, normalised query (see `validateQuery`).
 * @param overrides Dependencies to replace, mainly for tests.
 * @returns The merged response; it never rejects because of a provider failure.
 */
export async function searchAll(
  query: string,
  overrides: Partial<SearchDependencies> = {},
): Promise<SearchResponse> {
  const deps = { ...defaultDependencies(), ...overrides };

  const cached = deps.cache?.get(query);
  if (cached) return cached;

  // Filled in below for every provider, so the cast to a complete Record is
  // safe as long as `deps.providers` covers every SourceId (DEFAULT_PROVIDERS does).
  const sources = {} as Record<SourceId, SourceStatus>;
  const enabled = deps.providers.filter((provider) => {
    const isEnabled = provider.isEnabled(deps.config);
    if (!isEnabled) sources[provider.id] = { state: 'disabled', message: provider.disabledMessage };
    return isEnabled;
  });

  // allSettled (not all) so one rejection doesn't discard the other results.
  // Each provider gets its own timeout signal, so a slow source can't hold up
  // the response past `providerTimeoutMs`.
  const settled = await Promise.allSettled(
    enabled.map((provider) =>
      provider.search(query, {
        config: deps.config,
        fetchFn: deps.fetchFn,
        signal: AbortSignal.timeout(deps.config.providerTimeoutMs),
      }),
    ),
  );

  let answer: string | undefined;
  const seen = new Set<string>();
  const results: SearchResult[] = [];

  // `settled` has the same order as `enabled`, so the index maps an outcome
  // back to its provider.
  settled.forEach((outcome, index) => {
    const provider = enabled[index];
    // Needed for `noUncheckedIndexedAccess`; never true in practice.
    if (!provider) return;
    if (outcome.status === 'rejected') {
      sources[provider.id] = toStatus(provider, outcome.reason);
      return;
    }
    sources[provider.id] = { state: 'ok' };
    const output: ProviderOutput = outcome.value;
    // Keep the first answer in provider order.
    answer ??= output.answer;
    for (const result of output.results) {
      const key = urlKey(result.url);
      if (seen.has(key)) continue;
      seen.add(key);
      results.push(result);
    }
  });

  const response: SearchResponse = {
    query,
    answer,
    results,
    sources,
    generatedAt: deps.now().toISOString(),
  };

  if (isCompleteResponse(response)) deps.cache?.set(query, response, CACHE_TTL_MS);
  return response;
}
