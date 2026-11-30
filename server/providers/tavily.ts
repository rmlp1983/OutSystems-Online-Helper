import type { SearchResult } from '../../shared/search.js';
import { classifyUrl } from '../classify.js';
import { providerHttpError } from '../errors.js';
import { hostnameOf, isSafeHttpUrl, toSnippet } from '../text.js';
import { withOutSystemsContext, type SearchProvider } from './types.js';

const ENDPOINT = 'https://api.tavily.com/search';

interface TavilyResult {
  title?: string;
  url?: string;
  content?: string;
  published_date?: string;
}

interface TavilyResponse {
  answer?: string | null;
  results?: TavilyResult[];
}

/** Web search for documentation, articles and forum threads. 1 credit per call. */
export const tavilyProvider: SearchProvider = {
  id: 'tavily',
  disabledMessage: 'Web search is not configured (missing TAVILY_API_KEY).',

  isEnabled: (config) => Boolean(config.tavilyApiKey),

  async search(query, { config, signal, fetchFn }) {
    const response = await fetchFn(ENDPOINT, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.tavilyApiKey ?? ''}`,
      },
      body: JSON.stringify({
        query: withOutSystemsContext(query),
        search_depth: 'basic',
        max_results: 12,
        include_answer: 'basic',
      }),
    });

    if (!response.ok) throw providerHttpError('Web search', response.status);

    const data = (await response.json()) as TavilyResponse;

    const results: SearchResult[] = (data.results ?? [])
      .filter((item): item is TavilyResult & { url: string } =>
        Boolean(item.url && isSafeHttpUrl(item.url)),
      )
      .map((item, index) => ({
        id: `tavily-${index}`,
        title: toSnippet(item.title, 160) || hostnameOf(item.url),
        url: item.url,
        snippet: toSnippet(item.content),
        category: classifyUrl(item.url),
        source: 'tavily',
        site: hostnameOf(item.url),
        publishedAt: item.published_date || undefined,
      }));

    const answer = data.answer ? toSnippet(data.answer, 800) : undefined;
    return { results, answer };
  },
};
