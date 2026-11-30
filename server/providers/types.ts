import type { SearchResult, SourceId } from '../../shared/search.js';
import type { ServerConfig } from '../config.js';

export interface ProviderContext {
  config: ServerConfig;
  signal: AbortSignal;
  /** Injected so providers can be unit-tested without network access. */
  fetchFn: typeof fetch;
}

export interface ProviderOutput {
  results: SearchResult[];
  /** Optional short summary (Tavily only). */
  answer?: string;
}

export interface SearchProvider {
  id: SourceId;
  /** Shown when the provider has no API key configured. */
  disabledMessage: string;
  isEnabled(config: ServerConfig): boolean;
  search(query: string, context: ProviderContext): Promise<ProviderOutput>;
}

/** Adds "OutSystems" to the query unless the user already wrote it. */
export function withOutSystemsContext(query: string): string {
  return /outsystems/i.test(query) ? query : `OutSystems ${query}`;
}
