/**
 * API contract shared by the Vercel Function (server) and the React client.
 * Keep this file free of runtime dependencies: types and constants only.
 */

export const CATEGORIES = ['docs', 'videos', 'articles', 'qa'] as const;
export type Category = (typeof CATEGORIES)[number];

export const SOURCES = ['tavily', 'youtube', 'stackexchange'] as const;
export type SourceId = (typeof SOURCES)[number];

export type SourceState = 'ok' | 'error' | 'disabled' | 'rate_limited';

export interface SourceStatus {
  state: SourceState;
  /** Human-readable reason when state is not "ok". Never contains secrets. */
  message?: string;
}

export interface SearchResult {
  /** Stable id, unique within one response. */
  id: string;
  title: string;
  url: string;
  /** Short plain-text summary (no HTML). */
  snippet: string;
  category: Category;
  source: SourceId;
  /** Hostname shown to the user, e.g. "success.outsystems.com". */
  site: string;
  /** ISO 8601 date when known. */
  publishedAt?: string;
  /** Video thumbnail URL (YouTube only). */
  thumbnailUrl?: string;
  /** Channel or author name when known. */
  author?: string;
  /** Stack Overflow only. */
  score?: number;
  isAnswered?: boolean;
}

export interface SearchResponse {
  query: string;
  /** Short AI-generated summary from Tavily, when available. */
  answer?: string;
  results: SearchResult[];
  sources: Record<SourceId, SourceStatus>;
  /** ISO 8601 timestamp of when the response was produced. */
  generatedAt: string;
}

export interface ApiError {
  error: {
    code: 'invalid_query' | 'rate_limited' | 'method_not_allowed' | 'internal';
    message: string;
  };
}

export const QUERY_MIN_LENGTH = 2;
export const QUERY_MAX_LENGTH = 200;

/**
 * Normalises a user query so equivalent questions share one cache entry
 * (browser, CDN and server). Must stay identical on client and server.
 */
export function normalizeQuery(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').toLowerCase();
}
