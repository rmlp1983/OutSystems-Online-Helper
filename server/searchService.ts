import type { SearchResponse, SearchResult, SourceId, SourceStatus } from '../shared/search.js';
import { TtlCache } from './cache.js';
import { getConfig, type ServerConfig } from './config.js';
import { ProviderError } from './errors.js';
import { stackExchangeProvider } from './providers/stackExchange.js';
import { tavilyProvider } from './providers/tavily.js';
import type { ProviderOutput, SearchProvider } from './providers/types.js';
import { youtubeProvider } from './providers/youtube.js';

export const DEFAULT_PROVIDERS: readonly SearchProvider[] = [
  tavilyProvider,
  stackExchangeProvider,
  youtubeProvider,
];

export interface SearchDependencies {
  config: ServerConfig;
  fetchFn: typeof fetch;
  providers: readonly SearchProvider[];
  cache: TtlCache<SearchResponse> | null;
  now: () => Date;
}

const CACHE_TTL_MS = 60 * 60 * 1000;
const sharedCache = new TtlCache<SearchResponse>(200);

function defaultDependencies(): SearchDependencies {
  return {
    config: getConfig(),
    fetchFn: (input, init) => fetch(input, init),
    providers: DEFAULT_PROVIDERS,
    cache: sharedCache,
    now: () => new Date(),
  };
}

/** True when every configured source answered, so the response is safe to cache long. */
export function isCompleteResponse(response: SearchResponse): boolean {
  return Object.values(response.sources).every(
    (status) => status.state === 'ok' || status.state === 'disabled',
  );
}

function urlKey(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.hash = '';
    return `${parsed.hostname.replace(/^www\./, '')}${parsed.pathname.replace(/\/$/, '')}${parsed.search}`.toLowerCase();
  } catch {
    return url;
  }
}

function toStatus(provider: SearchProvider, error: unknown): SourceStatus {
  if (error instanceof ProviderError) return { state: error.state, message: error.message };
  if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
    return { state: 'error', message: `${provider.id} took too long to respond.` };
  }
  return { state: 'error', message: `${provider.id} is temporarily unavailable.` };
}

/**
 * Queries every enabled provider in parallel. One failing provider never fails
 * the whole search: its status is reported and the other results are returned.
 * Expects an already validated, normalised query.
 */
export async function searchAll(
  query: string,
  overrides: Partial<SearchDependencies> = {},
): Promise<SearchResponse> {
  const deps = { ...defaultDependencies(), ...overrides };

  const cached = deps.cache?.get(query);
  if (cached) return cached;

  const sources = {} as Record<SourceId, SourceStatus>;
  const enabled = deps.providers.filter((provider) => {
    const isEnabled = provider.isEnabled(deps.config);
    if (!isEnabled) sources[provider.id] = { state: 'disabled', message: provider.disabledMessage };
    return isEnabled;
  });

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

  settled.forEach((outcome, index) => {
    const provider = enabled[index];
    if (!provider) return;
    if (outcome.status === 'rejected') {
      sources[provider.id] = toStatus(provider, outcome.reason);
      return;
    }
    sources[provider.id] = { state: 'ok' };
    const output: ProviderOutput = outcome.value;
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
