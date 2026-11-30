import styles from './ResultsSkeleton.module.css';

/** Placeholder shown while results load. Hidden from assistive tech; a status message is announced instead. */
export function ResultsSkeleton() {
  return (
    <div className={styles.wrapper}>
      <p role="status" className="visually-hidden">
        Searching documentation, videos, articles and Q&amp;A…
      </p>
      <div aria-hidden="true" className={styles.answer}>
        <span className={`${styles.line} ${styles.short}`} />
        <span className={styles.line} />
        <span className={`${styles.line} ${styles.long}`} />
      </div>
      <div aria-hidden="true" className={styles.grid}>
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className={styles.card}>
            <span className={`${styles.line} ${styles.short}`} />
            <span className={styles.lineLarge} />
            <span className={styles.line} />
            <span className={`${styles.line} ${styles.medium}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
