/**
 * Text and URL sanitising helpers used by the providers.
 *
 * Upstream APIs return HTML fragments, markdown and HTML entities. Everything
 * is turned into short plain text on the server, so the React client can
 * render it as text (never as HTML) and stay safe under the strict CSP.
 */

/** Named entities seen in upstream titles and snippets; others are left as-is. */
const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  hellip: '…',
  mdash: '—',
  ndash: '–',
};

/**
 * Decodes the HTML entities that upstream APIs put in titles and snippets.
 * Handles hex (`&#x27;`), decimal (`&#39;`) and the named entities above;
 * unknown named entities are kept unchanged.
 */
export function decodeEntities(input: string): string {
  return input.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      return String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
    }
    if (entity.startsWith('#')) {
      return String.fromCodePoint(Number.parseInt(entity.slice(1), 10));
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });
}

/**
 * Turns arbitrary upstream text into a short, single-line plain-text snippet.
 *
 * Steps: strip HTML tags, decode entities, drop markdown markers, collapse
 * whitespace, then truncate with an ellipsis.
 *
 * @param input Raw text; `undefined` or empty gives `''`.
 * @param maxLength Maximum length before the ellipsis.
 * @returns Plain text of at most `maxLength` characters plus `…`.
 */
export function toSnippet(input: string | undefined, maxLength = 280): string {
  if (!input) return '';
  // Tags become spaces (not '') so words on either side don't merge. Entities
  // are decoded after stripping tags, so an encoded "&lt;b&gt;" stays as text.
  const text = decodeEntities(input.replace(/<[^>]*>/g, ' '))
    .replace(/[#*_`>[\]]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength);
  // Prefer cutting at a word boundary, unless that would lose more than 40%.
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > maxLength * 0.6 ? lastSpace : maxLength)}…`;
}

/**
 * Returns the hostname shown to users ("outsystems.com" rather than
 * "www.outsystems.com"), or `''` for an invalid URL.
 */
export function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

/**
 * Only http(s) links are passed to the browser.
 * Rejects `javascript:`, `data:` and other schemes that would be dangerous in
 * an `href`, as well as unparseable URLs.
 */
export function isSafeHttpUrl(url: string): boolean {
  try {
    const { protocol } = new URL(url);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}
