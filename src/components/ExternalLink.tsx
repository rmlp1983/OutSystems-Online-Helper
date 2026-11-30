/**
 * The one component for outbound links. Every link that leaves the app
 * should use it, so new-tab behaviour, `rel` and the screen-reader hint stay
 * consistent.
 */
import type { AnchorHTMLAttributes } from 'react';

/** Any anchor attributes except `target` and `rel`, which the component controls. `href` is required. */
type ExternalLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'target' | 'rel'> & {
  href: string;
};

/**
 * Opens in a new tab without giving the destination access to this page.
 *
 * `noopener` stops the new page from reaching `window.opener`; `noreferrer`
 * also withholds the Referer header. A visually hidden suffix tells
 * screen-reader users that the link opens a new tab.
 */
export function ExternalLink({ children, ...props }: ExternalLinkProps) {
  return (
    <a {...props} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}
