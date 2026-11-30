/**
 * App shell: skip link, header, main content and footer.
 *
 * The current question lives in the URL (`?q=`) rather than in React state,
 * so every search has a shareable link and the browser's back and forward
 * buttons move between searches.
 */
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { SearchPage, useQueryParam } from '../features/search';
import styles from './App.module.css';

/** Root component. Expects `AppProviders` (query client and theme) above it. */
export function App() {
  const [query, setQuery] = useQueryParam('q');

  return (
    <div className={styles.layout}>
      {/* First focusable element, so keyboard users can jump past the header. */}
      <a href="#main" className={styles.skipLink}>
        Skip to content
      </a>
      {/* The brand link clears the query, which returns to the home screen. */}
      <Header onHome={() => setQuery('')} />
      {/* tabIndex={-1} lets the skip link move focus here without adding a tab stop. */}
      <main id="main" tabIndex={-1} className={styles.main}>
        <SearchPage query={query} onSearch={setQuery} />
      </main>
      <Footer />
    </div>
  );
}
