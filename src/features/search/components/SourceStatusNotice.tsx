/**
 * Notice listing the sources that didn't contribute to the results (failed,
 * rate limited or not configured). A failing source never fails the search,
 * so this is how users learn that results may be incomplete.
 */
import type { SourceId, SourceStatus } from '../../../../shared/search';
import { SOURCE_LABELS } from '../categories';
import styles from './SourceStatusNotice.module.css';

interface SourceStatusNoticeProps {
  /** `SearchResponse.sources`; Partial so a missing source is tolerated. */
  sources: Partial<Record<SourceId, SourceStatus>>;
}

/** Explains which sources are missing from the results, if any. */
export function SourceStatusNotice({ sources }: SourceStatusNoticeProps) {
  // Object.entries loses the key type, hence the cast back to SourceId.
  const problems = (Object.entries(sources) as [SourceId, SourceStatus][]).filter(
    ([, status]) => status.state !== 'ok',
  );
  // Renders nothing when every source answered.
  if (problems.length === 0) return null;

  return (
    // A labelled <aside> is a complementary landmark that screen readers can find.
    <aside className={styles.notice} aria-label="Search source status">
      <p className={styles.title}>Some sources are missing from these results:</p>
      <ul className={styles.list}>
        {problems.map(([id, status]) => (
          <li key={id}>
            {/* The message comes from the server and never contains upstream details. */}
            <strong>{SOURCE_LABELS[id]}</strong>: {status.message ?? 'Unavailable right now.'}
          </li>
        ))}
      </ul>
    </aside>
  );
}
