/**
 * Card for a YouTube result: 16:9 thumbnail with a play badge, linked title
 * and channel/date line. Like ResultCard, the whole card is clickable through
 * the title link (see `.link::after` in VideoCard.module.css).
 */
import type { SearchResult } from '../../../../shared/search';
import { ExternalLink } from '../../../components/ExternalLink';
import { formatMonthYear } from '../../../lib/format';
import styles from './VideoCard.module.css';

interface VideoCardProps {
  /** A result with category "videos". */
  result: SearchResult;
}

/** Video result card. */
export function VideoCard({ result }: VideoCardProps) {
  const date = formatMonthYear(result.publishedAt);

  return (
    <article className={styles.card}>
      <div className={styles.thumbnail}>
        {/* thumbnailUrl is always on https://i.ytimg.com (enforced on the
            server), the only external image host the CSP allows. Empty alt:
            the title link already describes the video. Without a thumbnail,
            a plain placeholder keeps the card's shape. */}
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
        {/* "Channel · Mar 2025", or the site name when neither is known. */}
        <p className={styles.meta}>
          {[result.author, date].filter(Boolean).join(' · ') || result.site}
        </p>
      </div>
    </article>
  );
}
