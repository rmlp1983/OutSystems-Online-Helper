/**
 * TanStack Query hook for search results: the browser layer of the caching
 * strategy (CDN and server caches sit behind it).
 */
import { useQuery } from '@tanstack/react-query';
import { QUERY_MIN_LENGTH, normalizeQuery } from '../../../../shared/search';
import { fetchSearch, SearchApiError } from '../api/searchClient';

/**
 * Fetches results for a question. The query is normalised so that "Aggregates"
 * and " aggregates " share one cache entry in the browser, the CDN and the server.
 *
 * Disabled (no request) for queries shorter than `QUERY_MIN_LENGTH`.
 * Results stay fresh for 10 minutes (no refetch when returning to a search)
 * and are kept in memory for 30 minutes after they are last used.
 *
 * @param rawQuery The question as typed or as read from the URL.
 * @returns The TanStack Query result (`data`, `isPending`, `isError`, `refetch`…).
 */
export function useSearch(rawQuery: string) {
  const query = normalizeQuery(rawQuery);

  return useQuery({
    queryKey: ['search', query],
    queryFn: ({ signal }) => fetchSearch(query, signal),
    enabled: query.length >= QUERY_MIN_LENGTH,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    // Retry once for network or server hiccups, never for invalid input or rate limits.
    retry: (failureCount, error) =>
      failureCount < 1 &&
      !(error instanceof SearchApiError && error.status >= 400 && error.status < 500),
  });
}
