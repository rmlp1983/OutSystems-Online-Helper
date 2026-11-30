/**
 * Site footer: source attribution, the "not affiliated" disclaimer and the
 * author credit.
 *
 * The disclaimer must stay (the app is an independent community tool), and
 * the credit line uses the owner's exact wording; see CLAUDE.md before
 * changing either.
 */
import { ExternalLink } from './ExternalLink';
import styles from './Footer.module.css';

/** Author's LinkedIn page, linked from the credit line. */
const AUTHOR_PROFILE_URL = 'https://www.linkedin.com/in/ricardo-pereira-03385914a/';

/** Page footer. All outbound links use `ExternalLink`. */
export function Footer() {
  return (
    <footer className={styles.footer}>
      {/* `{' '}` keeps the spaces that JSX would otherwise drop at line breaks. */}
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
      {/* Owner's exact wording: keep it as is. */}
      <p className={styles.credit}>
        Made by{' '}
        <ExternalLink href={AUTHOR_PROFILE_URL} className={styles.authorLink}>
          Ricardo Pereira
        </ExternalLink>{' '}
        with my coworker <strong>Claude Code</strong>
      </p>
    </footer>
  );
}
