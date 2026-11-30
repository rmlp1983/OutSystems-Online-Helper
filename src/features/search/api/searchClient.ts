/**
 * Browser client for the app's own `/api/search` endpoint.
 *
 * The browser never calls Tavily, YouTube or Stack Exchange directly: API
 * keys stay on the server, and the CSP only allows `connect-src 'self'`.
 */
import type { ApiError, SearchResponse } from '../../../../shared/search';

/**
 * Error thrown by `fetchSearch`. Its message is always safe to show to users.
 * `status` is the HTTP status, or 0 when the server couldn't be reached;
 * `useSearch` uses it to skip retries for 4xx errors.
 */
export class SearchApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'SearchApiError';
    this.status = status;
  }
}

/** Runtime check for the `ApiError` shape, since the body is untrusted JSON. */
function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    typeof (value as ApiError).error?.message === 'string'
  );
}

/** Minimal runtime check for a `SearchResponse`: enough for the UI to render safely. */
function isSearchResponse(value: unknown): value is SearchResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    Array.isArray((value as SearchResponse).results) &&
    typeof (value as SearchResponse).sources === 'object'
  );
}

/**
 * Calls the app's own serverless endpoint. API keys never reach the browser.
 *
 * @param query Normalised query (see `useSearch`), so the URL is also a stable CDN cache key.
 * @param signal Abort signal from TanStack Query; cancels the request when it is no longer needed.
 * @returns The parsed `SearchResponse`.
 * @throws SearchApiError on network failure, a non-2xx status (with the
 *   server's message when it sent one) or an unexpected body. Aborts are
 *   re-thrown unchanged so TanStack Query treats them as cancellations.
 */
export async function fetchSearch(query: string, signal?: AbortSignal): Promise<SearchResponse> {
  let response: Response;
  try {
    response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
      signal,
      headers: { Accept: 'application/json' },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new SearchApiError('Could not reach the search service. Check your connection.', 0);
  }

  // A non-JSON body (for example a proxy error page) becomes null.
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message = isApiError(body)
      ? body.error.message
      : `The search service returned an error (${response.status}).`;
    throw new SearchApiError(message, response.status);
  }
  if (!isSearchResponse(body)) {
    throw new SearchApiError(
      'The search service returned an unexpected response.',
      response.status,
    );
  }
  return body;
}
