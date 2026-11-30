import type { Category } from '../shared/search.js';

const DOCS_PATTERNS: RegExp[] = [
  /^success\.outsystems\.com\/(documentation|support)/,
  /^(www\.)?outsystems\.com\/(tk\/)?(docs|documentation|training|learn)/,
  /^learn\.outsystems\.com/,
  /^docs\./,
];

const QA_PATTERNS: RegExp[] = [
  /^(www\.)?outsystems\.com\/forums?\//,
  /^(www\.)?(stackoverflow|serverfault|superuser)\.com\/questions\//,
  /^[a-z]+\.stackexchange\.com\/questions\//,
  /^(www\.)?reddit\.com\/r\//,
];

const VIDEO_PATTERNS: RegExp[] = [
  /^(www\.|m\.)?youtube\.com\/watch/,
  /^youtu\.be\//,
  /^(www\.)?vimeo\.com\/\d+/,
];

/** Classifies a web result (from the general web search) by its URL. */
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
