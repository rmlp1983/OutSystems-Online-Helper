/**
 * Tavily provider: general web search for documentation, articles and forum
 * threads, plus the short "quick answer" shown above the results.
 *
 * Free tier: 1,000 credits a month; a basic search costs 1 credit. Requires
 * `TAVILY_API_KEY`; without it the source reports `disabled`.
 */
import type { SearchResult } from '../../shared/search.js';
import { classifyUrl } from '../classify.js';
import { providerHttpError } from '../errors.js';
import { hostnameOf, isSafeHttpUrl, toSnippet } from '../text.js';
import { withOutSystemsContext, type SearchProvider } from './types.js';

const ENDPOINT = 'https://api.tavily.com/search';

/**
 * Sites that rank for "OutSystems" but never help with a how-to question:
 * company directories and contact-lookup pages about OutSystems the business,
 * and job boards. Sent to Tavily as `exclude_domains` (no extra credit cost),
 * so their result slots go to useful pages, and also filtered out here in case
 * one slips through. Subdomains are excluded too.
 */
export const EXCLUDED_DOMAINS: readonly string[] = [
  'zoominfo.com',
  'rocketreach.co',
  'apollo.io',
  'signalhire.com',
  'contactout.com',
  'lusha.com',
  'leadiq.com',
  'crunchbase.com',
  'cbinsights.com',
  'pitchbook.com',
  'dnb.com',
  'craft.co',
  'owler.com',
  // Tavily's own "knowledge" company-profile pages.
  'tavily.com',
  'glassdoor.com',
  'indeed.com',
];

/** True when `url`'s host is an excluded domain or one of its subdomains. */
function isExcludedSite(url: string): boolean {
  const host = new URL(url).hostname.toLowerCase();
  return EXCLUDED_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

/** The subset of a Tavily result that the app uses. Every field is optional: upstream data is untrusted. */
interface TavilyResult {
  title?: string;
  url?: string;
  content?: string;
  published_date?: string;
}

/** The subset of the Tavily search response that the app uses. */
interface TavilyResponse {
  answer?: string | null;
  results?: TavilyResult[];
}

/** Web search for documentation, articles and forum threads. 1 credit per call. */
export const tavilyProvider: SearchProvider = {
  id: 'tavily',
  disabledMessage: 'Web search is not configured (missing TAVILY_API_KEY).',

  isEnabled: (config) => Boolean(config.tavilyApiKey),

  /**
   * Sends one POST search. Throws a `ProviderError` for non-2xx replies
   * (see `providerHttpError`). Results with a missing or non-http(s) URL, or
   * from an excluded site, are dropped; the rest are categorised by URL.
   */
  async search(query, { config, signal, fetchFn }) {
    const response = await fetchFn(ENDPOINT, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.tavilyApiKey ?? ''}`,
      },
      // `basic` depth keeps each call at 1 credit; `include_answer` asks for
      // the short summary shown as the quick answer.
      body: JSON.stringify({
        query: withOutSystemsContext(query),
        search_depth: 'basic',
        max_results: 12,
        include_answer: 'basic',
        exclude_domains: EXCLUDED_DOMAINS,
      }),
    });

    if (!response.ok) throw providerHttpError('Web search', response.status);

    const data = (await response.json()) as TavilyResponse;

    const results: SearchResult[] = (data.results ?? [])
      .filter((item): item is TavilyResult & { url: string } =>
        Boolean(item.url && isSafeHttpUrl(item.url) && !isExcludedSite(item.url)),
      )
      .map((item, index) => ({
        // Tavily has no stable result id; the index is unique within one response.
        id: `tavily-${index}`,
        title: toSnippet(item.title, 160) || hostnameOf(item.url),
        url: item.url,
        snippet: toSnippet(item.content),
        category: classifyUrl(item.url),
        source: 'tavily',
        site: hostnameOf(item.url),
        publishedAt: item.published_date || undefined,
      }));

    // The answer may contain markdown; toSnippet turns it into plain text.
    const answer = data.answer ? toSnippet(data.answer, 800) : undefined;
    return { results, answer };
  },
};
