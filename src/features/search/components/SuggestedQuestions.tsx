/** Example questions on the home screen, shown as clickable chips. */
import { SUGGESTED_QUESTIONS } from '../suggestions';
import styles from './SuggestedQuestions.module.css';

interface SuggestedQuestionsProps {
  /** Called with the chosen question; the page searches for it straight away. */
  onSelect: (question: string) => void;
}

/** List of suggestion buttons (buttons, not links: they trigger a search in place). */
export function SuggestedQuestions({ onSelect }: SuggestedQuestionsProps) {
  return (
    <section aria-labelledby="suggested-heading" className={styles.wrapper}>
      <h2 id="suggested-heading" className={styles.heading}>
        Try one of these
      </h2>
      <ul className={styles.list}>
        {SUGGESTED_QUESTIONS.map((question) => (
          <li key={question}>
            <button type="button" className={styles.chip} onClick={() => onSelect(question)}>
              {question}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
