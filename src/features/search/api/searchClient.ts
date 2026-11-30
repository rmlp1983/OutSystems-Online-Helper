import type { ApiError, SearchResponse } from '../../../../shared/search';

export class SearchApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'SearchApiError';
    this.status = status;
  }
}

function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    typeof (value as ApiError).error?.message === 'string'
  );
}

function isSearchResponse(value: unknown): value is SearchResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    Array.isArray((value as SearchResponse).results) &&
    typeof (value as SearchResponse).sources === 'object'
  );
}

/** Calls the app's own serverless endpoint. API keys never reach the browser. */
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
