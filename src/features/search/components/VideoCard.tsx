import type { SearchResult } from '../../../../shared/search';
import { ExternalLink } from '../../../components/ExternalLink';
import { formatMonthYear } from '../../../lib/format';
import styles from './VideoCard.module.css';

interface VideoCardProps {
  result: SearchResult;
}

export function VideoCard({ result }: VideoCardProps) {
  const date = formatMonthYear(result.publishedAt);

  return (
    <article className={styles.card}>
      <div className={styles.thumbnail}>
        {result.thumbnailUrl ? (
          <img src={result.thumbnailUrl} alt="" loading="lazy" decoding="async" />
        ) : (
          <div className={styles.placeholder} />
        )}
        <span className={styles.play} aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M8 5.5v13l10.5-6.5z" />
          </svg>
        </span>
      </div>
      <div className={styles.body}>
        <h3 className={styles.title}>
          <ExternalLink href={result.url} className={styles.link}>
            {result.title}
          </ExternalLink>
        </h3>
        <p className={styles.meta}>
          {[result.author, date].filter(Boolean).join(' · ') || result.site}
        </p>
      </div>
    </article>
  );
}
