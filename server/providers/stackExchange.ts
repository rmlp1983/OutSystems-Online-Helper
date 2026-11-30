/**
 * Stack Exchange provider: Stack Overflow questions tagged `outsystems`.
 *
 * Works without a key (300 requests a day per IP); the optional
 * `STACKEXCHANGE_KEY` raises that to 10,000. This source is always enabled.
 */
import type { SearchResult } from '../../shared/search.js';
import { ProviderError, providerHttpError } from '../errors.js';
import { isSafeHttpUrl, toSnippet } from '../text.js';
import type { SearchProvider } from './types.js';

/**
 * "similar" matches natural-language questions against question titles,
 * which suits free-form user input better than keyword search.
 */
const ENDPOINT = 'https://api.stackexchange.com/2.3/similar';

/** The subset of a question that the app uses (requested with `filter=withbody`). */
interface StackExchangeItem {
  question_id?: number;
  title?: string;
  link?: string;
  body?: string;
  score?: number;
  is_answered?: boolean;
  /** Unix time in seconds. */
  creation_date?: number;
  owner?: { display_name?: string };
}

/** Response wrapper. `error_id` and `error_name` are set on failures, including throttling. */
interface StackExchangeResponse {
  items?: StackExchangeItem[];
  error_id?: number;
  error_name?: string;
}

/** Stack Overflow questions tagged "outsystems". Works without an API key. */
export const stackExchangeProvider: SearchProvider = {
  id: 'stackexchange',
  disabledMessage: 'Stack Overflow search is disabled.',

  isEnabled: () => true,

  /**
   * Runs one `/similar` query. Throws a `rate_limited` `ProviderError` when
   * throttled, and a `ProviderError` from `providerHttpError` for other
   * non-2xx replies.
   */
  async search(query, { config, signal, fetchFn }) {
    const params = new URLSearchParams({
      title: query,
      // Restrict to OutSystems questions, so no keyword needs adding to the query.
      tagged: 'outsystems',
      site: 'stackoverflow',
      order: 'desc',
      sort: 'relevance',
      pagesize: '8',
      // Built-in filter that adds the question body, used for the snippet.
      filter: 'withbody',
    });
    if (config.stackExchangeKey) params.set('key', config.stackExchangeKey);

    const response = await fetchFn(`${ENDPOINT}?${params.toString()}`, { signal });
    // Parse the body before checking `ok`: error replies carry JSON details
    // (needed for the throttling check). A non-JSON body becomes `{}`.
    const data = (await response.json().catch(() => ({}))) as StackExchangeResponse;

    // Stack Exchange reports throttling as HTTP 400 with error_id 502.
    if (data.error_id === 502 || data.error_name === 'throttle_violation') {
      throw new ProviderError('rate_limited', 'Stack Overflow quota reached. Try again later.');
    }
    if (!response.ok) throw providerHttpError('Stack Overflow', response.status);

    // flatMap with [] / [item] filters and maps in one pass.
    const results: SearchResult[] = (data.items ?? []).flatMap((item) => {
      if (!item.question_id || !item.link || !isSafeHttpUrl(item.link)) return [];
      return [
        {
          id: `stackexchange-${item.question_id}`,
          title: toSnippet(item.title, 200),
          url: item.link,
          // The body is HTML; toSnippet reduces it to plain text.
          snippet: toSnippet(item.body, 220),
          category: 'qa' as const,
          source: 'stackexchange' as const,
          site: 'stackoverflow.com',
          publishedAt: item.creation_date
            ? new Date(item.creation_date * 1000).toISOString()
            : undefined,
          author: item.owner?.display_name ? toSnippet(item.owner.display_name, 80) : undefined,
          score: item.score,
          isAnswered: item.is_answered,
        },
      ];
    });

    return { results };
  },
};
