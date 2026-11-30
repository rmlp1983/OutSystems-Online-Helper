import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { SearchPage, useQueryParam } from '../features/search';
import styles from './App.module.css';

export function App() {
  const [query, setQuery] = useQueryParam('q');

  return (
    <div className={styles.layout}>
      <a href="#main" className={styles.skipLink}>
        Skip to content
      </a>
      <Header onHome={() => setQuery('')} />
      <main id="main" tabIndex={-1} className={styles.main}>
        <SearchPage query={query} onSearch={setQuery} />
      </main>
      <Footer />
    </div>
  );
}
