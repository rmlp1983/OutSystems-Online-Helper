/**
 * HTTP layer for `GET /api/search`: method check → validation → rate limit →
 * `searchAll` → JSON with CDN cache headers.
 *
 * It works on standard Web `Request`/`Response`, so it is shared by the Vercel
 * Function (`api/search.ts`) and the Vite dev server plugin (`vite.config.ts`).
 * Relative imports end in `.js` because the server code is compiled with
 * `module: nodenext` and runs as native ESM on Vercel.
 */
import type { ApiError } from '../shared/search.js';
import { RateLimiter } from './rateLimit.js';
import { isCompleteResponse, searchAll, type SearchDependencies } from './searchService.js';
import { validateQuery } from './validation.js';

/**
 * Module-level limiter: 30 searches a minute per client IP. Its state lives in
 * one warm function instance only (Vercel may run several), so it is a
 * best-effort burst guard for the free API quotas, not a global limit.
 */
const limiter = new RateLimiter(30, 60_000);

/** Successful complete answers are cached at the CDN for a day, then revalidated. */
const CACHE_COMPLETE = 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800';
/** Partial answers (a source failed) are cached briefly so a retry can recover. */
const CACHE_PARTIAL = 'public, max-age=0, s-maxage=60';

/** Builds a JSON response with the security and content-type headers every reply needs. */
function json(body: unknown, status: number, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      ...headers,
    },
  });
}

/**
 * Builds an `ApiError` response. Errors are never cached (`no-store`), so a
 * transient failure doesn't stick at the CDN. Messages are generic and
 * user-facing: no upstream details or stack traces.
 */
function apiError(status: number, code: ApiError['error']['code'], message: string, headers = {}) {
  const body: ApiError = { error: { code, message } };
  return json(body, status, { 'Cache-Control': 'no-store', ...headers });
}

/**
 * Identifies the client for rate limiting. Behind Vercel's proxy the real
 * client IP is the first entry of `x-forwarded-for`; `x-real-ip` is a
 * fallback, and `unknown` groups requests with neither header (for example
 * in local development).
 */
function clientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  return forwarded?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
}

/**
 * Framework-agnostic handler for GET /api/search?q=...
 * Used by the Vercel Function and by the Vite dev server.
 *
 * Status codes: 200 with a `SearchResponse` (even when some sources failed;
 * see `sources`), 400 for an invalid query, 405 for other methods, 429 when
 * rate limited (with `Retry-After`), 500 for unexpected errors.
 *
 * @param request Incoming request; the question is read from `?q=`.
 * @param deps Optional overrides for the search dependencies (used by tests).
 * @param rateLimiter Limiter to use; defaults to the module-level instance.
 * @returns The JSON response.
 */
export async function handleSearchRequest(
  request: Request,
  deps: Partial<SearchDependencies> = {},
  rateLimiter: RateLimiter = limiter,
): Promise<Response> {
  if (request.method !== 'GET') {
    return apiError(405, 'method_not_allowed', 'Use GET.', { Allow: 'GET' });
  }

  // Validation also normalises the query (trim, collapse spaces, lower-case),
  // so equivalent questions share one in-memory cache entry.
  const validation = validateQuery(new URL(request.url).searchParams.get('q'));
  if (!validation.ok) return apiError(400, 'invalid_query', validation.message);

  // Checked after validation, so malformed requests don't use up a client's budget.
  if (!rateLimiter.allow(clientKey(request))) {
    return apiError(429, 'rate_limited', 'Too many searches. Please wait a minute.', {
      'Retry-After': '60',
    });
  }

  try {
    const response = await searchAll(validation.query, deps);
    // Only complete answers get the long CDN TTL. A partial answer (a source
    // failed or hit its quota) expires quickly so the next request can retry.
    return json(response, 200, {
      'Cache-Control': isCompleteResponse(response) ? CACHE_COMPLETE : CACHE_PARTIAL,
    });
  } catch (error) {
    // Log the details for the server logs; the client only gets a generic message.
    console.error('search failed', error);
    return apiError(500, 'internal', 'Something went wrong. Please try again.');
  }
}
