/**
 * Error types for search providers.
 *
 * Providers throw `ProviderError` to say how their source should be reported
 * in `SearchResponse.sources`. `searchAll` catches every provider error, so a
 * failing source never fails the whole request. Messages here are shown to
 * users, so they must never include upstream response bodies or secrets.
 */
import type { SourceState } from '../shared/search.js';

/** Error raised by a provider; carries the state to report for that source. */
export class ProviderError extends Error {
  /** Source state to report: `error`, `disabled` or `rate_limited` (never `ok`). */
  readonly state: Exclude<SourceState, 'ok'>;

  /**
   * @param state Source state to report.
   * @param message User-facing message; must not contain upstream details.
   */
  constructor(state: Exclude<SourceState, 'ok'>, message: string) {
    super(message);
    this.name = 'ProviderError';
    this.state = state;
  }
}

/** HTTP statuses that mean "quota or plan limit reached" (429; Tavily also uses 432/433). */
const QUOTA_STATUSES = new Set([429, 432, 433]);

/**
 * Maps an upstream HTTP status to a provider error without leaking response bodies.
 *
 * Only real quota signals are reported as `rate_limited`. A 401 or 403 almost
 * always means a configuration problem (wrong key, API not enabled, key
 * restrictions), so it is reported as an `error` that points at the key.
 * Providers that can tell quota apart from configuration inside a 403
 * (YouTube) pass `isQuota` explicitly.
 *
 * @param provider User-facing source name, for example "Web search".
 * @param status Upstream HTTP status code.
 * @param isQuota Overrides the status-based quota detection when the provider knows better.
 * @returns A `ProviderError` for the provider to throw.
 */
export function providerHttpError(
  provider: string,
  status: number,
  isQuota: boolean = QUOTA_STATUSES.has(status),
): ProviderError {
  if (isQuota) {
    return new ProviderError('rate_limited', `${provider} quota reached. Try again later.`);
  }
  if (status === 401 || status === 403) {
    return new ProviderError(
      'error',
      `${provider} rejected the request. Check the API key and that the API is enabled for it.`,
    );
  }
  return new ProviderError('error', `${provider} returned HTTP ${status}.`);
}
