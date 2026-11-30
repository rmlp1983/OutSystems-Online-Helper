import { SUGGESTED_QUESTIONS } from '../suggestions';
import styles from './SuggestedQuestions.module.css';

interface SuggestedQuestionsProps {
  onSelect: (question: string) => void;
}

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
