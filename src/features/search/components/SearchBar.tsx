/**
 * The question input and Search button, with client-side validation that
 * mirrors the server's limits (`QUERY_MIN_LENGTH`, `QUERY_MAX_LENGTH`).
 */
import { useId, useState, type FormEvent } from 'react';
import { QUERY_MAX_LENGTH, QUERY_MIN_LENGTH, normalizeQuery } from '../../../../shared/search';
import styles from './SearchBar.module.css';

interface SearchBarProps {
  /** Starting text. Remount with a new `key` to reset it (e.g. on back navigation). */
  initialValue?: string;
  /** Shows a spinner and disables the button while a request is in flight. */
  isSearching?: boolean;
  /** Called with the tidied question (trimmed, single spaces, original casing). */
  onSearch: (query: string) => void;
}

/**
 * Search form. The text is local state, so typing doesn't touch the URL
 * until the form is submitted.
 */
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
    // role="search" exposes a search landmark. noValidate: validation messages
    // come from this component, not from the browser's own popups.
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
            // Clear the error as soon as the user edits the text.
            if (error) setError(null);
          }}
          placeholder="e.g. How do I paginate a Table in Reactive Web?"
          maxLength={QUERY_MAX_LENGTH}
          autoComplete="off"
          enterKeyHint="search"
          // Link the field to its error so screen readers read it with the field.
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
      {/* role="alert" announces the error as soon as it appears. */}
      {error && (
        <p id={errorId} role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </form>
  );
}
