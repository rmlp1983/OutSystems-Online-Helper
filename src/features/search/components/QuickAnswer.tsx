import styles from './QuickAnswer.module.css';

interface QuickAnswerProps {
  answer: string;
}

export function QuickAnswer({ answer }: QuickAnswerProps) {
  return (
    <section className={styles.card} aria-labelledby="quick-answer-heading">
      <h2 id="quick-answer-heading" className={styles.heading}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.icon}>
          <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
        </svg>
        Quick answer
      </h2>
      <p className={styles.answer}>{answer}</p>
      <p className={styles.note}>
        Automatically summarised from web results. Check the sources below before relying on it.
      </p>
    </section>
  );
}
