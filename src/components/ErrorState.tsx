/**
 * Error message for a failed search, with an optional retry button. Shares
 * its styles with `EmptyState` (StateMessage.module.css).
 */
import styles from './StateMessage.module.css';

interface ErrorStateProps {
  /** User-facing message, for example the `ApiError` message from the server. */
  message: string;
  /** When given, a "Try again" button calls it. */
  onRetry?: () => void;
}

/**
 * Error box. `role="alert"` makes screen readers announce it as soon as it
 * appears, without moving focus.
 */
export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className={styles.box} role="alert">
      <svg viewBox="0 0 24 24" aria-hidden="true" className={`${styles.icon} ${styles.danger}`}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7.5v5.5M12 16.5v.01" />
      </svg>
      <h2 className={styles.title}>The search didn't work</h2>
      <p className={styles.message}>{message}</p>
      {onRetry && (
        <button type="button" className={styles.button} onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
