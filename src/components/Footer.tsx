import { ExternalLink } from './ExternalLink';
import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <p>
        Results come from <ExternalLink href="https://tavily.com">Tavily</ExternalLink>,{' '}
        <ExternalLink href="https://www.youtube.com">YouTube</ExternalLink> and{' '}
        <ExternalLink href="https://stackoverflow.com/questions/tagged/outsystems">
          Stack Overflow
        </ExternalLink>
        . Always confirm details in the official documentation.
      </p>
      <p>
        An independent community tool, not affiliated with or endorsed by OutSystems. OutSystems is
        a trademark of its owner.
      </p>
    </footer>
  );
}
