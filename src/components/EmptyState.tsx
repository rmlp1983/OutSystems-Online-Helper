/**
 * Neutral full-width message, used when a search returns nothing. Shares its
 * styles with `ErrorState` (StateMessage.module.css).
 */
import type { ReactNode } from 'react';
import styles from './StateMessage.module.css';

interface EmptyStateProps {
  /** Heading text. */
  title: string;
  /** Explanation below the heading. */
  message: string;
  /** Optional call to action rendered below the message (for example a button). */
  action?: ReactNode;
}

/** Message box with a decorative search icon, a heading and optional action. */
export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <div className={styles.box}>
      {/* Decorative, so hidden from assistive technology. */}
      <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.icon}>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5M8.5 11h5" />
      </svg>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.message}>{message}</p>
      {action}
    </div>
  );
}
