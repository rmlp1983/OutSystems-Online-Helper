/**
 * Site header: the brand link (back to the home screen) and the theme switch.
 * Uses the app's own favicon as the logo; the OutSystems logo is deliberately
 * not used (independent community tool).
 */
import { ThemeToggle } from '../features/theme';
import styles from './Header.module.css';

interface HeaderProps {
  /** Called when the brand link is clicked; the app clears the query. */
  onHome: () => void;
}

/** Sticky page header with the brand link and `ThemeToggle`. */
export function Header({ onHome }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        {/* A real link to "/" (meaningful without JS and in the context menu).
            Plain left-clicks are intercepted to clear the query without a page
            reload; modified clicks (Ctrl/Cmd/Shift/Alt, middle button) are left
            to the browser so "open in new tab/window" keeps working. */}
        <a
          href="/"
          className={styles.brand}
          onClick={(event) => {
            const isModified =
              event.button !== 0 ||
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              event.altKey;
            if (isModified || event.defaultPrevented) return;
            event.preventDefault();
            onHome();
          }}
        >
          {/* Empty alt: decorative, the link text names the destination. */}
          <img src="/favicon.svg" alt="" width="32" height="32" className={styles.logo} />
          <span>
            OutSystems <strong>Online Helper</strong>
          </span>
        </a>
        <ThemeToggle />
      </div>
    </header>
  );
}
