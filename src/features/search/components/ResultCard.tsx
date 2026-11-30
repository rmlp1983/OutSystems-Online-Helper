/**
 * Card for one docs, article or Q&A result: category badge, site, linked
 * title, snippet and a metadata row. The whole card is clickable through the
 * title link (see `.link::after` in ResultCard.module.css).
 */
import type { SearchResult } from '../../../../shared/search';
import { ExternalLink } from '../../../components/ExternalLink';
import { formatMonthYear } from '../../../lib/format';
import { CATEGORY_META } from '../categories';
import styles from './ResultCard.module.css';

interface ResultCardProps {
  result: SearchResult;
}

/** Card for docs, articles and Q&A results. Videos use VideoCard. */
export function ResultCard({ result }: ResultCardProps) {
  const date = formatMonthYear(result.publishedAt);
  const meta = CATEGORY_META[result.category];

  return (
    // `data-category` lets the CSS pick the badge colour per category.
    <article className={styles.card} data-category={result.category}>
      <div className={styles.header}>
        <span className={styles.badge}>{meta.singular}</span>
        <span className={styles.site}>{result.site}</span>
      </div>
      <h3 className={styles.title}>
        <ExternalLink href={result.url} className={styles.link}>
          {result.title}
        </ExternalLink>
      </h3>
      {result.snippet && <p className={styles.snippet}>{result.snippet}</p>}
      {/* Metadata as a description list: each value has a visually hidden term
          (Status, Score, Author, Published) so screen readers announce what it is. */}
      {(date || result.author || result.score !== undefined) && (
        <dl className={styles.meta}>
          {result.isAnswered !== undefined && (
            <div className={result.isAnswered ? styles.answered : undefined}>
              <dt className="visually-hidden">Status</dt>
              <dd>{result.isAnswered ? '✓ Answered' : 'Unanswered'}</dd>
            </div>
          )}
          {result.score !== undefined && (
            <div>
              <dt className="visually-hidden">Score</dt>
              <dd>
                {result.score} {Math.abs(result.score) === 1 ? 'vote' : 'votes'}
              </dd>
            </div>
          )}
          {result.author && (
            <div>
              <dt className="visually-hidden">Author</dt>
              <dd>{result.author}</dd>
            </div>
          )}
          {date && (
            <div>
              <dt className="visually-hidden">Published</dt>
              <dd>
                <time dateTime={result.publishedAt}>{date}</time>
              </dd>
            </div>
          )}
        </dl>
      )}
    </article>
  );
}
