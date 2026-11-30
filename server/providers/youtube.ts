/**
 * YouTube provider: video results from the YouTube Data API v3 `search`
 * endpoint.
 *
 * Free tier: 10,000 quota units a day, and each search costs 100 (about 100
 * searches a day), which is why the caching layers matter most for this
 * source. Requires `YOUTUBE_API_KEY`; without it the source reports `disabled`.
 */
import type { SearchResult } from '../../shared/search.js';
import { providerHttpError } from '../errors.js';
import { toSnippet } from '../text.js';
import { withOutSystemsContext, type SearchProvider } from './types.js';

const ENDPOINT = 'https://www.googleapis.com/youtube/v3/search';

interface YouTubeThumbnail {
  url?: string;
}

/** The subset of a YouTube search item that the app uses. Every field is optional: upstream data is untrusted. */
interface YouTubeItem {
  id?: { videoId?: string };
  snippet?: {
    title?: string;
    description?: string;
    channelTitle?: string;
    publishedAt?: string;
    thumbnails?: { medium?: YouTubeThumbnail; high?: YouTubeThumbnail; default?: YouTubeThumbnail };
  };
}

interface YouTubeResponse {
  items?: YouTubeItem[];
}

/** Google API error body: `{ error: { errors: [{ reason }] } }`. */
interface YouTubeErrorBody {
  error?: { errors?: { reason?: string }[] };
}

/** Error reasons that mean the daily quota or a rate limit was hit (not a configuration problem). */
const QUOTA_REASONS = new Set([
  'quotaExceeded',
  'dailyLimitExceeded',
  'rateLimitExceeded',
  'userRateLimitExceeded',
]);

/** Reads the first error reason from a failed YouTube response; '' if the body is missing or not JSON. */
async function readErrorReason(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as YouTubeErrorBody | null;
  return body?.error?.errors?.[0]?.reason ?? '';
}

/** Video search. Each call costs 100 of the 10,000 free daily quota units. */
export const youtubeProvider: SearchProvider = {
  id: 'youtube',
  disabledMessage: 'Video search is not configured (missing YOUTUBE_API_KEY).',

  isEnabled: (config) => Boolean(config.youtubeApiKey),

  /**
   * Runs one video search. Throws a `ProviderError` for non-2xx replies
   * (a 403 usually means the daily quota is used up). Items without a valid
   * video id are dropped.
   */
  async search(query, { config, signal, fetchFn }) {
    const params = new URLSearchParams({
      part: 'snippet',
      type: 'video',
      maxResults: '8',
      safeSearch: 'strict',
      q: withOutSystemsContext(query),
      // The API takes the key as a query parameter. The request is made
      // server-side, so the key never reaches the browser.
      key: config.youtubeApiKey ?? '',
    });

    const response = await fetchFn(`${ENDPOINT}?${params.toString()}`, { signal });
    if (!response.ok) {
      // YouTube answers 403 both for exhausted quota and for configuration
      // problems (API not enabled, key restricted), so read the reason to
      // tell them apart. Only the reason code is used; the body is never shown.
      const reason = await readErrorReason(response);
      throw providerHttpError(
        'Video search',
        response.status,
        response.status === 429 || QUOTA_REASONS.has(reason),
      );
    }

    const data = (await response.json()) as YouTubeResponse;

    // flatMap with [] / [item] filters and maps in one pass.
    const results: SearchResult[] = (data.items ?? []).flatMap((item) => {
      const videoId = item.id?.videoId;
      const snippet = item.snippet;
      // The id is interpolated into the watch URL, so only accept the
      // characters a video id can contain.
      if (!videoId || !/^[\w-]{6,20}$/.test(videoId) || !snippet) return [];
      const thumbnail =
        snippet.thumbnails?.medium?.url ??
        snippet.thumbnails?.high?.url ??
        snippet.thumbnails?.default?.url;
      return [
        {
          id: `youtube-${videoId}`,
          title: toSnippet(snippet.title, 160),
          // Built from the id rather than taken from upstream, so it is always a YouTube link.
          url: `https://www.youtube.com/watch?v=${videoId}`,
          snippet: toSnippet(snippet.description, 200),
          category: 'videos' as const,
          source: 'youtube' as const,
          site: 'youtube.com',
          publishedAt: snippet.publishedAt,
          // The CSP (vercel.json) allows images only from 'self' and
          // https://i.ytimg.com, so any other host would be blocked anyway.
          // Dropping it lets the card show its placeholder instead.
          thumbnailUrl: thumbnail?.startsWith('https://i.ytimg.com/') ? thumbnail : undefined,
          author: snippet.channelTitle ? toSnippet(snippet.channelTitle, 80) : undefined,
        },
      ];
    });

    return { results };
  },
};
