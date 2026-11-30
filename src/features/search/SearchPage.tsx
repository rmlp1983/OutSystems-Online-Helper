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
  query: string;
  onSearch: (query: string) => void;
}

export function SearchPage({ query, onSearch }: SearchPageProps) {
  const normalized = normalizeQuery(query);
  const hasQuery = normalized.length >= QUERY_MIN_LENGTH;
  const search = useSearch(query);

  useEffect(() => {
    document.title = hasQuery ? `${query} · ${APP_TITLE}` : APP_TITLE;
  }, [hasQuery, query]);

  return (
    <>
      <section className={styles.hero} data-compact={hasQuery || undefined}>
        {hasQuery ? (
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
          <SearchBar
            key={query}
            initialValue={query}
            isSearching={hasQuery && search.isFetching}
            onSearch={onSearch}
          />
        </div>
      </section>

      <div className={styles.content}>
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
          <SearchResults key={normalized} data={search.data} />
        )}
      </div>
    </>
  );
}
