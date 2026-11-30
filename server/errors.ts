import type { SourceState } from '../shared/search.js';

/** Error raised by a provider; carries the state to report for that source. */
export class ProviderError extends Error {
  readonly state: Exclude<SourceState, 'ok'>;

  constructor(state: Exclude<SourceState, 'ok'>, message: string) {
    super(message);
    this.name = 'ProviderError';
    this.state = state;
  }
}

/** Maps an upstream HTTP status to a provider error without leaking response bodies. */
export function providerHttpError(provider: string, status: number): ProviderError {
  if (status === 429 || status === 403) {
    return new ProviderError('rate_limited', `${provider} quota reached. Try again later.`);
  }
  if (status === 401) {
    return new ProviderError('error', `${provider} rejected the API key.`);
  }
  return new ProviderError('error', `${provider} returned HTTP ${status}.`);
}
