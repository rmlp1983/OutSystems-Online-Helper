/**
 * The provider contract. Each search source (Tavily, YouTube, Stack Exchange)
 * implements `SearchProvider`, and `searchAll` treats them uniformly.
 */
import type { SearchResult, SourceId } from '../../shared/search.js';
import type { ServerConfig } from '../config.js';

/** Per-call inputs that `searchAll` passes to a provider. */
export interface ProviderContext {
  config: ServerConfig;
  /** Aborts the upstream request when the per-provider timeout elapses. */
  signal: AbortSignal;
  /** Injected so providers can be unit-tested without network access. */
  fetchFn: typeof fetch;
}

/** What a provider returns on success. */
export interface ProviderOutput {
  results: SearchResult[];
  /** Optional short summary (Tavily only). */
  answer?: string;
}

/**
 * A search source. `search` may reject: throw a `ProviderError` to report a
 * specific state (for example `rate_limited`); any other error is reported
 * as a generic `error` without its details.
 */
export interface SearchProvider {
  id: SourceId;
  /** Shown when the provider has no API key configured. */
  disabledMessage: string;
  /** False when required configuration (an API key) is missing; the source is then skipped. */
  isEnabled(config: ServerConfig): boolean;
  /** Queries the source with a normalised query and maps the reply to shared results. */
  search(query: string, context: ProviderContext): Promise<ProviderOutput>;
}

/**
 * Adds "OutSystems" to the query unless the user already wrote it.
 * Tavily and YouTube search the whole web, so this keeps results on topic.
 * Stack Exchange doesn't need it: it filters by the `outsystems` tag instead.
 */
export function withOutSystemsContext(query: string): string {
  return /outsystems/i.test(query) ? query : `OutSystems ${query}`;
}
