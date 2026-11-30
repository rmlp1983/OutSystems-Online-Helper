import { useId, useState, type FormEvent } from 'react';
import { QUERY_MAX_LENGTH, QUERY_MIN_LENGTH, normalizeQuery } from '../../../../shared/search';
import styles from './SearchBar.module.css';

interface SearchBarProps {
  /** Starting text. Remount with a new `key` to reset it (e.g. on back navigation). */
  initialValue?: string;
  isSearching?: boolean;
  onSearch: (query: string) => void;
}

export function SearchBar({ initialValue = '', isSearching = false, onSearch }: SearchBarProps) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();
  const errorId = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (normalizeQuery(value).length < QUERY_MIN_LENGTH) {
      setError(`Type at least ${QUERY_MIN_LENGTH} characters to search.`);
      return;
    }
    setError(null);
    // Keep the user's casing for display; the search hook normalises for caching.
    onSearch(value.trim().replace(/\s+/g, ' '));
  }

  return (
    <form role="search" className={styles.form} onSubmit={handleSubmit} noValidate>
      <label htmlFor={inputId} className="visually-hidden">
        Your OutSystems question
      </label>
      <div className={styles.field}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.icon}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          id={inputId}
          type="search"
          className={styles.input}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            if (error) setError(null);
          }}
          placeholder="e.g. How do I paginate a Table in Reactive Web?"
          maxLength={QUERY_MAX_LENGTH}
          autoComplete="off"
          enterKeyHint="search"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
        <button type="submit" className={styles.button} disabled={isSearching}>
          {isSearching ? (
            <>
              <span className={styles.spinner} aria-hidden="true" />
              <span>Searching</span>
            </>
          ) : (
            'Search'
          )}
        </button>
      </div>
      {error && (
        <p id={errorId} role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </form>
  );
}
