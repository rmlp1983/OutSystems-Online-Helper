import { ThemeToggle } from '../features/theme';
import styles from './Header.module.css';

interface HeaderProps {
  onHome: () => void;
}

export function Header({ onHome }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <a
          href="/"
          className={styles.brand}
          onClick={(event) => {
            event.preventDefault();
            onHome();
          }}
        >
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
