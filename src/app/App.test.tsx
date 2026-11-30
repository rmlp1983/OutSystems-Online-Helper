/**
 * End-to-end UI tests for the whole app in jsdom: home screen, searching,
 * URL sync, result tabs, shared links and error handling.
 *
 * `fetch` is replaced with `vi.stubGlobal`, so `/api/search` returns canned
 * responses and no network is used. `src/test/setup.ts` resets the URL,
 * localStorage and theme after each test.
 */
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SearchResponse } from '../../shared/search';
import { renderWithProviders } from '../test/render';
import { App } from './App';

/** Canned API response: one docs result, one answered Q&A result, YouTube disabled. */
const RESPONSE: SearchResponse = {
  query: 'aggregates',
  answer: 'Aggregates let you query entities visually.',
  generatedAt: '2026-01-01T00:00:00Z',
  sources: {
    tavily: { state: 'ok' },
    stackexchange: { state: 'ok' },
    youtube: { state: 'disabled', message: 'Video search is not configured.' },
  },
  results: [
    {
      id: '1',
      title: 'Aggregates documentation',
      url: 'https://success.outsystems.com/documentation/aggregates',
      snippet: 'How to use aggregates.',
      category: 'docs',
      source: 'tavily',
      site: 'success.outsystems.com',
    },
    {
      id: '2',
      title: 'Aggregate with join returns duplicates',
      url: 'https://stackoverflow.com/questions/1',
      snippet: 'Question body',
      category: 'qa',
      source: 'stackexchange',
      site: 'stackoverflow.com',
      score: 4,
      isAnswered: true,
    },
  ],
};

/** Replaces the global `fetch` with a mock that always resolves to `response`. */
function stubFetch(response: Response) {
  const fetchMock = vi.fn<typeof fetch>(async () => response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('App', () => {
  it('shows the home screen with suggestions', () => {
    renderWithProviders(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Ask anything about OutSystems',
    );
    expect(screen.getByRole('button', { name: /aggregates differ/i })).toBeInTheDocument();
  });

  it('searches, updates the URL and shows grouped results', async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch(new Response(JSON.stringify(RESPONSE), { status: 200 }));
    renderWithProviders(<App />);

    await user.type(screen.getByLabelText('Your OutSystems question'), 'Aggregates{Enter}');

    expect(await screen.findByText('Aggregates documentation')).toBeInTheDocument();
    // The API gets the normalised query (one cache key), while the URL keeps
    // what the user typed.
    expect(fetchMock).toHaveBeenCalledWith('/api/search?q=aggregates', expect.anything());
    expect(window.location.search).toBe('?q=Aggregates');

    expect(screen.getByText(RESPONSE.answer ?? '')).toBeInTheDocument();
    expect(screen.getByLabelText('Search source status')).toHaveTextContent(
      'Video search is not configured.',
    );

    // Switching to the Q&A tab shows only Q&A results.
    await user.click(screen.getByRole('tab', { name: /q&a/i }));
    const panel = screen.getByRole('tabpanel');
    expect(within(panel).getByText('Aggregate with join returns duplicates')).toBeInTheDocument();
    expect(within(panel).queryByText('Aggregates documentation')).not.toBeInTheDocument();
    expect(within(panel).getByText('✓ Answered')).toBeInTheDocument();
  });

  it('loads results from a shared link', async () => {
    // Simulate opening a shared /?q=… link before the app mounts.
    window.history.replaceState(null, '', '/?q=aggregates');
    stubFetch(new Response(JSON.stringify(RESPONSE), { status: 200 }));
    renderWithProviders(<App />);
    expect(await screen.findByText('Aggregates documentation')).toBeInTheDocument();
  });

  it('shows the server error message', async () => {
    window.history.replaceState(null, '', '/?q=aggregates');
    stubFetch(
      new Response(
        JSON.stringify({ error: { code: 'rate_limited', message: 'Too many searches.' } }),
        { status: 429 },
      ),
    );
    renderWithProviders(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many searches.');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
