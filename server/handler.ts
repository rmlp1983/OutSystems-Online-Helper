import type { ApiError } from '../shared/search.js';
import { RateLimiter } from './rateLimit.js';
import { isCompleteResponse, searchAll, type SearchDependencies } from './searchService.js';
import { validateQuery } from './validation.js';

const limiter = new RateLimiter(30, 60_000);

/** Successful complete answers are cached at the CDN for a day, then revalidated. */
const CACHE_COMPLETE = 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800';
/** Partial answers (a source failed) are cached briefly so a retry can recover. */
const CACHE_PARTIAL = 'public, max-age=0, s-maxage=60';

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

function apiError(status: number, code: ApiError['error']['code'], message: string, headers = {}) {
  const body: ApiError = { error: { code, message } };
  return json(body, status, { 'Cache-Control': 'no-store', ...headers });
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  return forwarded?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
}

/**
 * Framework-agnostic handler for GET /api/search?q=...
 * Used by the Vercel Function and by the Vite dev server.
 */
export async function handleSearchRequest(
  request: Request,
  deps: Partial<SearchDependencies> = {},
  rateLimiter: RateLimiter = limiter,
): Promise<Response> {
  if (request.method !== 'GET') {
    return apiError(405, 'method_not_allowed', 'Use GET.', { Allow: 'GET' });
  }

  const validation = validateQuery(new URL(request.url).searchParams.get('q'));
  if (!validation.ok) return apiError(400, 'invalid_query', validation.message);

  if (!rateLimiter.allow(clientKey(request))) {
    return apiError(429, 'rate_limited', 'Too many searches. Please wait a minute.', {
      'Retry-After': '60',
    });
  }

  try {
    const response = await searchAll(validation.query, deps);
    return json(response, 200, {
      'Cache-Control': isCompleteResponse(response) ? CACHE_COMPLETE : CACHE_PARTIAL,
    });
  } catch (error) {
    console.error('search failed', error);
    return apiError(500, 'internal', 'Something went wrong. Please try again.');
  }
}
