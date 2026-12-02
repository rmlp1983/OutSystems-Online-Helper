// @vitest-environment node
/**
 * Tests for the three providers. Each gets a mocked `fetchFn` (see
 * server/test/helpers.ts), so the tests check the outgoing request and the
 * mapping of canned upstream replies without calling any real API.
 */
import { describe, expect, it } from 'vitest';
import { ProviderError } from '../errors.js';
import { jsonResponse, mockFetch, providerContext } from '../test/helpers.js';
import { stackExchangeProvider } from './stackExchange.js';
import { tavilyProvider } from './tavily.js';
import { youtubeProvider } from './youtube.js';

// Request shape (auth header, query context), result sanitising and
// categorising, quota mapping, and disabling without a key.
describe('tavilyProvider', () => {
  it('sends an authenticated request and classifies results', async () => {
    const fetchFn = mockFetch(
      jsonResponse({
        answer: 'Aggregates are **visual** queries.',
        results: [
          {
            title: 'Aggregates &amp; queries',
            url: 'https://success.outsystems.com/documentation/11/aggregates',
            content: 'Use aggregates to fetch data.',
          },
          { title: 'Blog', url: 'https://medium.com/x/outsystems', content: 'An article.' },
          // Must be dropped: not an http(s) URL.
          { title: 'Bad link', url: 'javascript:alert(1)', content: 'nope' },
        ],
      }),
    );

    const output = await tavilyProvider.search('aggregates', providerContext(fetchFn));

    const [url, init] = fetchFn.mock.calls[0] ?? [];
    expect(url).toBe('https://api.tavily.com/search');
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer tavily-test-key');
    expect(JSON.parse(String(init?.body))).toMatchObject({ query: 'OutSystems aggregates' });

    expect(output.answer).toBe('Aggregates are visual queries.');
    expect(output.results).toHaveLength(2);
    expect(output.results[0]).toMatchObject({
      title: 'Aggregates & queries',
      category: 'docs',
      site: 'success.outsystems.com',
      source: 'tavily',
    });
    expect(output.results[1]?.category).toBe('articles');
  });

  it('excludes directory and job sites from the search and the results', async () => {
    const fetchFn = mockFetch(
      jsonResponse({
        results: [
          { title: 'OutSystems company profile', url: 'https://www.zoominfo.com/c/outsystems/1' },
          { title: 'OutSystems contacts', url: 'https://rocketreach.co/outsystems-profile' },
          { title: 'Useful post', url: 'https://medium.com/x/outsystems-tips' },
        ],
      }),
    );

    const output = await tavilyProvider.search('aggregates', providerContext(fetchFn));

    const body = JSON.parse(String(fetchFn.mock.calls[0]?.[1]?.body));
    expect(body.exclude_domains).toEqual(
      expect.arrayContaining(['zoominfo.com', 'rocketreach.co']),
    );
    expect(output.results.map((r) => r.site)).toEqual(['medium.com']);
  });

  it('does not add "OutSystems" twice', async () => {
    const fetchFn = mockFetch(jsonResponse({ results: [] }));
    await tavilyProvider.search('outsystems timers', providerContext(fetchFn));
    expect(JSON.parse(String(fetchFn.mock.calls[0]?.[1]?.body)).query).toBe('outsystems timers');
  });

  it('reports quota errors as rate limited', async () => {
    const fetchFn = mockFetch(jsonResponse({}, 429));
    await expect(tavilyProvider.search('x', providerContext(fetchFn))).rejects.toMatchObject({
      state: 'rate_limited',
    });
  });

  it('is disabled without an API key', () => {
    expect(tavilyProvider.isEnabled({ providerTimeoutMs: 1 })).toBe(false);
  });
});

// Mapping of video items, the i.ytimg.com-only thumbnail rule (CSP) and
// dropping items without a video id.
describe('youtubeProvider', () => {
  it('maps videos and keeps only trusted thumbnails', async () => {
    const fetchFn = mockFetch(
      jsonResponse({
        items: [
          {
            id: { videoId: 'abc123DEF_-' },
            snippet: {
              title: 'Reactive Web &#39;tips&#39;',
              description: 'A tutorial',
              channelTitle: 'Channel',
              publishedAt: '2025-03-01T00:00:00Z',
              thumbnails: { medium: { url: 'https://i.ytimg.com/vi/abc/mq.jpg' } },
            },
          },
          {
            id: { videoId: 'zzz999zzz99' },
            snippet: { title: 'Other', thumbnails: { medium: { url: 'https://evil.test/x.jpg' } } },
          },
          { id: {}, snippet: { title: 'No id' } },
        ],
      }),
    );

    const { results } = await youtubeProvider.search('reactive', providerContext(fetchFn));

    const requested = new URL(String(fetchFn.mock.calls[0]?.[0]));
    expect(requested.searchParams.get('q')).toBe('OutSystems reactive');
    expect(requested.searchParams.get('key')).toBe('youtube-test-key');

    expect(results).toHaveLength(2);
    expect(results[0]).toMatchObject({
      title: "Reactive Web 'tips'",
      url: 'https://www.youtube.com/watch?v=abc123DEF_-',
      category: 'videos',
      thumbnailUrl: 'https://i.ytimg.com/vi/abc/mq.jpg',
      author: 'Channel',
    });
    expect(results[1]?.thumbnailUrl).toBeUndefined();
  });
});

// Keyless requests tagged "outsystems", mapping of questions (HTML body,
// Unix timestamps) and detection of throttling replies.
describe('stackExchangeProvider', () => {
  it('maps questions and works without a key', async () => {
    const fetchFn = mockFetch(
      jsonResponse({
        items: [
          {
            question_id: 42,
            title: 'How to use &quot;Aggregate&quot;?',
            link: 'https://stackoverflow.com/questions/42/how-to-use-aggregate',
            body: '<p>I tried <code>GetUsers</code></p>',
            score: 3,
            is_answered: true,
            creation_date: 1_700_000_000,
            owner: { display_name: 'dev' },
          },
        ],
      }),
    );

    // A config with no API keys at all, to prove the source works keyless.
    const { results } = await stackExchangeProvider.search(
      'aggregate',
      providerContext(fetchFn, { providerTimeoutMs: 1000 }),
    );

    const requested = new URL(String(fetchFn.mock.calls[0]?.[0]));
    expect(requested.searchParams.get('tagged')).toBe('outsystems');
    expect(requested.searchParams.has('key')).toBe(false);
    expect(results[0]).toMatchObject({
      title: 'How to use "Aggregate"?',
      snippet: 'I tried GetUsers',
      category: 'qa',
      score: 3,
      isAnswered: true,
      publishedAt: '2023-11-14T22:13:20.000Z',
    });
  });

  it('detects throttling', async () => {
    // Stack Exchange signals throttling with HTTP 400 and error_id 502.
    const fetchFn = mockFetch(
      jsonResponse({ error_id: 502, error_name: 'throttle_violation' }, 400),
    );
    const promise = stackExchangeProvider.search('x', providerContext(fetchFn));
    await expect(promise).rejects.toBeInstanceOf(ProviderError);
    await expect(promise).rejects.toMatchObject({ state: 'rate_limited' });
  });
});

/** A YouTube 403 error response with the given reason code. */
const youtubeError = (reason: string) =>
  jsonResponse({ error: { code: 403, errors: [{ reason }] } }, 403);

// Error mapping: YouTube uses HTTP 403 both for exhausted quota and for
// configuration problems, so the error reason decides which one users see.
describe('youtubeProvider errors', () => {
  it('reports quotaExceeded as rate limited', async () => {
    const fetchFn = mockFetch(youtubeError('quotaExceeded'));
    await expect(youtubeProvider.search('x', providerContext(fetchFn))).rejects.toMatchObject({
      state: 'rate_limited',
    });
  });

  it.each(['accessNotConfigured', 'forbidden', 'ipRefererBlocked'])(
    'reports %s as a configuration error, not a quota problem',
    async (reason) => {
      const fetchFn = mockFetch(youtubeError(reason));
      const promise = youtubeProvider.search('x', providerContext(fetchFn));
      await expect(promise).rejects.toMatchObject({ state: 'error' });
      await expect(promise).rejects.toThrow(/API key/);
    },
  );

  it('treats a 403 without a JSON body as a configuration error', async () => {
    const fetchFn = mockFetch(new Response('Forbidden', { status: 403 }));
    await expect(youtubeProvider.search('x', providerContext(fetchFn))).rejects.toMatchObject({
      state: 'error',
    });
  });
});
