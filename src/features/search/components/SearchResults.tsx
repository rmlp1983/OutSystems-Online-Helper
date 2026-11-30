/**
 * Results view for one search: source status notice, quick answer, then the
 * results grouped into tabs. The "All" tab shows a short preview per category
 * with a "See all" button; each category tab shows its full list.
 */
import { useMemo, useState } from 'react';
import type { Category, SearchResponse, SearchResult } from '../../../../shared/search';
import { EmptyState } from '../../../components/EmptyState';
import { CATEGORY_META, CATEGORY_ORDER } from '../categories';
import { QuickAnswer } from './QuickAnswer';
import { ResultCard } from './ResultCard';
import { ResultTabs, type TabItem } from './ResultTabs';
import { SourceStatusNotice } from './SourceStatusNotice';
import { VideoCard } from './VideoCard';
import styles from './SearchResults.module.css';

/** "all" plus one tab per category. */
type TabId = 'all' | Category;

/** How many results each category shows on the "All" tab before "See all". */
const PREVIEW_COUNT = 4;

/** Splits results by category, keeping the server's order within each group. */
function groupByCategory(results: SearchResult[]): Record<Category, SearchResult[]> {
  const groups: Record<Category, SearchResult[]> = { docs: [], videos: [], articles: [], qa: [] };
  for (const result of results) groups[result.category].push(result);
  return groups;
}

/** A list of result cards; videos use their own card and a wider grid. */
function ResultGrid({ results, category }: { results: SearchResult[]; category: Category }) {
  const isVideo = category === 'videos';
  return (
    <ul className={isVideo ? styles.videoGrid : styles.grid}>
      {results.map((result) => (
        <li key={result.id}>
          {isVideo ? <VideoCard result={result} /> : <ResultCard result={result} />}
        </li>
      ))}
    </ul>
  );
}

interface SearchResultsProps {
  /** A successful API response. */
  data: SearchResponse;
}

/**
 * Remount with `key={query}` so the selected tab resets for each new search.
 * (SearchPage keys it by the normalised query.)
 */
export function SearchResults({ data }: SearchResultsProps) {
  const [selected, setSelected] = useState<TabId>('all');
  const groups = useMemo(() => groupByCategory(data.results), [data.results]);

  const tabs: TabItem<TabId>[] = [
    { id: 'all', label: 'All', count: data.results.length },
    ...CATEGORY_ORDER.map((category) => ({
      id: category,
      label: CATEGORY_META[category].label,
      count: groups[category].length,
    })),
  ];

  const hasResults = data.results.length > 0;

  return (
    <div className={styles.wrapper}>
      {/* Shown first, so users know when a source is missing before reading the results. */}
      <SourceStatusNotice sources={data.sources} />
      {data.answer && <QuickAnswer answer={data.answer} />}

      {!hasResults ? (
        <EmptyState
          title="No results found"
          message="Try fewer or different words, or name the OutSystems feature you are asking about."
        />
      ) : (
        <ResultTabs tabs={tabs} selected={selected} onSelect={setSelected}>
          {selected === 'all' ? (
            // One section per non-empty category, each with a preview of its results.
            <div className={styles.sections}>
              {CATEGORY_ORDER.filter((category) => groups[category].length > 0).map((category) => {
                const items = groups[category];
                const meta = CATEGORY_META[category];
                return (
                  <section
                    key={category}
                    aria-labelledby={`section-${category}`}
                    className={styles.section}
                  >
                    <div className={styles.sectionHeader}>
                      <div>
                        <h2 id={`section-${category}`} className={styles.sectionTitle}>
                          {meta.label}
                        </h2>
                        <p className={styles.sectionDescription}>{meta.description}</p>
                      </div>
                      {/* Switches to the category's tab instead of expanding in place. */}
                      {items.length > PREVIEW_COUNT && (
                        <button
                          type="button"
                          className={styles.seeAll}
                          onClick={() => setSelected(category)}
                        >
                          See all {items.length} <span aria-hidden="true">→</span>
                        </button>
                      )}
                    </div>
                    <ResultGrid results={items.slice(0, PREVIEW_COUNT)} category={category} />
                  </section>
                );
              })}
            </div>
          ) : groups[selected].length > 0 ? (
            <ResultGrid results={groups[selected]} category={selected} />
          ) : (
            <EmptyState
              title={`No ${CATEGORY_META[selected].label.toLowerCase()} for this question`}
              message="Check the other tabs, or rephrase your question."
            />
          )}
        </ResultTabs>
      )}
    </div>
  );
}
