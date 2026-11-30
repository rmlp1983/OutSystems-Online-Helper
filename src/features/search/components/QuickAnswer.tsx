/**
 * The short AI-generated summary (from Tavily) shown above the results, with
 * a note telling users to verify it against the sources.
 */
import styles from './QuickAnswer.module.css';

interface QuickAnswerProps {
  /** Plain-text summary, already sanitised on the server. */
  answer: string;
}

/**
 * Quick-answer card. A labelled `<section>` is a landmark region, so screen
 * reader users can jump straight to it.
 */
export function QuickAnswer({ answer }: QuickAnswerProps) {
  return (
    <section className={styles.card} aria-labelledby="quick-answer-heading">
      <h2 id="quick-answer-heading" className={styles.heading}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.icon}>
          <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
        </svg>
        Quick answer
      </h2>
      {/* Rendered as text, never as HTML. */}
      <p className={styles.answer}>{answer}</p>
      <p className={styles.note}>
        Automatically summarised from web results. Check the sources below before relying on it.
      </p>
    </section>
  );
}
