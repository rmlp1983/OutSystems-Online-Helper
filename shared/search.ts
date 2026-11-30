/**
 * API contract shared by the Vercel Function (server) and the React client.
 * Keep this file free of runtime dependencies: types and constants only.
 *
 * Imported with a `.js` extension from `api/` and `server/` (nodenext
 * resolution) and without one from `src/` (bundler resolution); both resolve
 * to this file.
 */

/** Result categories, in tab order. Each one is a tab in the UI (next to "All"). */
export const CATEGORIES = ['docs', 'videos', 'articles', 'qa'] as const;
/** One of `CATEGORIES`. */
export type Category = (typeof CATEGORIES)[number];

/** Upstream sources; each one has a status in every response. */
export const SOURCES = ['tavily', 'youtube', 'stackexchange'] as const;
/** One of `SOURCES`. */
export type SourceId = (typeof SOURCES)[number];

/**
 * Outcome of one source for one search: `ok`; `error` (failed or timed out);
 * `disabled` (no API key configured); `rate_limited` (quota or throttling).
 */
export type SourceState = 'ok' | 'error' | 'disabled' | 'rate_limited';

/** Per-source status reported in `SearchResponse.sources`. */
export interface SourceStatus {
  state: SourceState;
  /** Human-readable reason when state is not "ok". Never contains secrets. */
  message?: string;
}

/** One result card. All text fields are plain text, already sanitised on the server. */
export interface SearchResult {
  /** Stable id, unique within one response. */
  id: string;
  title: string;
  /** Absolute http(s) URL (checked on the server). */
  url: string;
  /** Short plain-text summary (no HTML). */
  snippet: string;
  category: Category;
  source: SourceId;
  /** Hostname shown to the user, e.g. "success.outsystems.com". */
  site: string;
  /** ISO 8601 date when known. */
  publishedAt?: string;
  /** Video thumbnail URL (YouTube only, always on https://i.ytimg.com because of the CSP). */
  thumbnailUrl?: string;
  /** Channel or author name when known. */
  author?: string;
  /** Stack Overflow only. */
  score?: number;
  /** Stack Overflow only: whether the question has an accepted or upvoted answer. */
  isAnswered?: boolean;
}

/** Body of a successful `GET /api/search` response. */
export interface SearchResponse {
  /** The normalised query that was searched. */
  query: string;
  /** Short AI-generated summary from Tavily, when available. */
  answer?: string;
  /** Merged results from every source, de-duplicated by URL. */
  results: SearchResult[];
  /** Status of every source. A failing source is reported here instead of failing the request. */
  sources: Record<SourceId, SourceStatus>;
  /** ISO 8601 timestamp of when the response was produced. */
  generatedAt: string;
}

/** Body of every non-2xx response. Messages are user-facing and never include upstream details. */
export interface ApiError {
  error: {
    code: 'invalid_query' | 'rate_limited' | 'method_not_allowed' | 'internal';
    message: string;
  };
}

/** Shortest accepted query, after normalisation. */
export const QUERY_MIN_LENGTH = 2;
/** Longest accepted query, after normalisation. */
export const QUERY_MAX_LENGTH = 200;

/**
 * Normalises a user query so equivalent questions share one cache entry
 * (browser, CDN and server). Must stay identical on client and server.
 * Trims, collapses runs of whitespace to one space and lower-cases.
 */
export function normalizeQuery(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').toLowerCase();
}
