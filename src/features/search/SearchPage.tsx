/**
 * The single page of the app. Without a query it shows the home screen
 * (hero, suggested questions, category overview); with one it shows a compact
 * hero and the loading, error or results state.
 *
 * The query comes from the URL (`useQueryParam` in `App`), so this component
 * only renders it and reports new searches through `onSearch`.
 */
import { useEffect } from 'react';
import { QUERY_MIN_LENGTH, normalizeQuery } from '../../../shared/search';
import { ErrorState } from '../../components/ErrorState';
import { CATEGORY_META, CATEGORY_ORDER } from './categories';
import { ResultsSkeleton } from './components/ResultsSkeleton';
import { SearchBar } from './components/SearchBar';
import { SearchResults } from './components/SearchResults';
import { SuggestedQuestions } from './components/SuggestedQuestions';
import { useSearch } from './hooks/useSearch';
import styles from './SearchPage.module.css';

const APP_TITLE = 'OutSystems Online Helper';

interface SearchPageProps {
  /** The question as it appears in the URL (user's casing, not normalised). */
  query: string;
  /** Starts a new search (updates the URL). */
  onSearch: (query: string) => void;
}

/** Home screen or search results, depending on `query`. */
export function SearchPage({ query, onSearch }: SearchPageProps) {
  const normalized = normalizeQuery(query);
  // Same minimum as the server, so a too-short `?q=` shows the home screen
  // instead of a request that would be rejected.
  const hasQuery = normalized.length >= QUERY_MIN_LENGTH;
  const search = useSearch(query);

  // The tab title names the question, which helps with history and bookmarks.
  useEffect(() => {
    document.title = hasQuery ? `${query} · ${APP_TITLE}` : APP_TITLE;
  }, [hasQuery, query]);

  return (
    <>
      {/* `data-compact` (a CSS hook) shrinks the hero once results are shown;
          `|| undefined` omits the attribute entirely when false. */}
      <section className={styles.hero} data-compact={hasQuery || undefined}>
        {hasQuery ? (
          // Keeps one h1 per page for screen-reader navigation without showing it.
          <h1 className="visually-hidden">Results for “{query}”</h1>
        ) : (
          <>
            <p className={styles.eyebrow}>Docs · Videos · Articles · Q&amp;A</p>
            <h1 className={styles.title}>
              Ask anything about <span className={styles.highlight}>OutSystems</span>
            </h1>
            <p className={styles.lead}>
              Get documentation, tutorials, articles and community answers from across the web in
              one search.
            </p>
          </>
        )}
        <div className={styles.searchBar}>
          {/* `key={query}` remounts the bar whenever the URL query changes
              (back/forward, suggestion, home link), so its text resets to the
              new `initialValue` without syncing state in an effect. */}
          <SearchBar
            key={query}
            initialValue={query}
            isSearching={hasQuery && search.isFetching}
            onSearch={onSearch}
          />
        </div>
      </section>

      <div className={styles.content}>
        {/* Exactly one state: home, loading (no data yet), error or results. */}
        {!hasQuery ? (
          <div className={styles.intro}>
            <SuggestedQuestions onSelect={onSearch} />
            <ul className={styles.features} aria-label="What you will find">
              {CATEGORY_ORDER.map((category) => (
                <li key={category} className={styles.feature} data-category={category}>
                  <strong>{CATEGORY_META[category].label}</strong>
                  <span>{CATEGORY_META[category].description}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : search.isPending ? (
          <ResultsSkeleton />
        ) : search.isError ? (
          <ErrorState message={search.error.message} onRetry={() => void search.refetch()} />
        ) : (
          // Keyed by the normalised query, so the selected tab resets for each
          // new search but not when only the casing in the URL changes.
          <SearchResults key={normalized} data={search.data} />
        )}
      </div>
    </>
  );
}
