import type { SourceId, SourceStatus } from '../../../../shared/search';
import { SOURCE_LABELS } from '../categories';
import styles from './SourceStatusNotice.module.css';

interface SourceStatusNoticeProps {
  sources: Partial<Record<SourceId, SourceStatus>>;
}

/** Explains which sources are missing from the results, if any. */
export function SourceStatusNotice({ sources }: SourceStatusNoticeProps) {
  const problems = (Object.entries(sources) as [SourceId, SourceStatus][]).filter(
    ([, status]) => status.state !== 'ok',
  );
  if (problems.length === 0) return null;

  return (
    <aside className={styles.notice} aria-label="Search source status">
      <p className={styles.title}>Some sources are missing from these results:</p>
      <ul className={styles.list}>
        {problems.map(([id, status]) => (
          <li key={id}>
            <strong>{SOURCE_LABELS[id]}</strong>: {status.message ?? 'Unavailable right now.'}
          </li>
        ))}
      </ul>
    </aside>
  );
}
