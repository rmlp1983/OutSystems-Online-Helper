import type { SearchResult } from '../../shared/search.js';
import { providerHttpError } from '../errors.js';
import { toSnippet } from '../text.js';
import { withOutSystemsContext, type SearchProvider } from './types.js';

const ENDPOINT = 'https://www.googleapis.com/youtube/v3/search';

interface YouTubeThumbnail {
  url?: string;
}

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

/** Video search. Each call costs 100 of the 10,000 free daily quota units. */
export const youtubeProvider: SearchProvider = {
  id: 'youtube',
  disabledMessage: 'Video search is not configured (missing YOUTUBE_API_KEY).',

  isEnabled: (config) => Boolean(config.youtubeApiKey),

  async search(query, { config, signal, fetchFn }) {
    const params = new URLSearchParams({
      part: 'snippet',
      type: 'video',
      maxResults: '8',
      safeSearch: 'strict',
      q: withOutSystemsContext(query),
      key: config.youtubeApiKey ?? '',
    });

    const response = await fetchFn(`${ENDPOINT}?${params.toString()}`, { signal });
    if (!response.ok) throw providerHttpError('Video search', response.status);

    const data = (await response.json()) as YouTubeResponse;

    const results: SearchResult[] = (data.items ?? []).flatMap((item) => {
      const videoId = item.id?.videoId;
      const snippet = item.snippet;
      if (!videoId || !/^[\w-]{6,20}$/.test(videoId) || !snippet) return [];
      const thumbnail =
        snippet.thumbnails?.medium?.url ??
        snippet.thumbnails?.high?.url ??
        snippet.thumbnails?.default?.url;
      return [
        {
          id: `youtube-${videoId}`,
          title: toSnippet(snippet.title, 160),
          url: `https://www.youtube.com/watch?v=${videoId}`,
          snippet: toSnippet(snippet.description, 200),
          category: 'videos' as const,
          source: 'youtube' as const,
          site: 'youtube.com',
          publishedAt: snippet.publishedAt,
          thumbnailUrl: thumbnail?.startsWith('https://i.ytimg.com/') ? thumbnail : undefined,
          author: snippet.channelTitle ? toSnippet(snippet.channelTitle, 80) : undefined,
        },
      ];
    });

    return { results };
  },
};
