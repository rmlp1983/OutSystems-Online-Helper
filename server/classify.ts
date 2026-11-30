/**
 * URL-based categorisation for general web results.
 *
 * Tavily returns a mixed list of pages, so each result is sorted into one of
 * the shared `Category` values (docs, videos, articles, qa) from its host and
 * path. YouTube and Stack Exchange results don't pass through here: their
 * providers set the category directly.
 */
import type { Category } from '../shared/search.js';

// Patterns are matched against "hostname + pathname" in lower case, with no
// protocol, query string or hash (see `classifyUrl`).

/** Official OutSystems documentation, training and any `docs.*` host. */
const DOCS_PATTERNS: RegExp[] = [
  /^success\.outsystems\.com\/(documentation|support)/,
  /^(www\.)?outsystems\.com\/(tk\/)?(docs|documentation|training|learn)/,
  /^learn\.outsystems\.com/,
  /^docs\./,
];

/** Forums and Q&A sites: OutSystems forums, the Stack Exchange network, Reddit. */
const QA_PATTERNS: RegExp[] = [
  /^(www\.)?outsystems\.com\/forums?\//,
  /^(www\.)?(stackoverflow|serverfault|superuser)\.com\/questions\//,
  /^[a-z]+\.stackexchange\.com\/questions\//,
  /^(www\.)?reddit\.com\/r\//,
];

/** Video pages that the web search may return alongside the YouTube provider. */
const VIDEO_PATTERNS: RegExp[] = [
  /^(www\.|m\.)?youtube\.com\/watch/,
  /^youtu\.be\//,
  /^(www\.)?vimeo\.com\/\d+/,
];

/**
 * Classifies a web result (from the general web search) by its URL.
 *
 * Checks run from most to least specific (videos, then Q&A, then docs);
 * anything else, including an unparseable URL, counts as an article.
 *
 * @param url Absolute result URL.
 * @returns The category to group the result under.
 */
export function classifyUrl(url: string): Category {
  let key: string;
  try {
    const parsed = new URL(url);
    key = `${parsed.hostname}${parsed.pathname}`.toLowerCase();
  } catch {
    return 'articles';
  }
  if (VIDEO_PATTERNS.some((p) => p.test(key))) return 'videos';
  if (QA_PATTERNS.some((p) => p.test(key))) return 'qa';
  if (DOCS_PATTERNS.some((p) => p.test(key))) return 'docs';
  return 'articles';
}
