/**
 * Display metadata for result categories and sources: labels, descriptions
 * and tab order. Kept out of the component files because those may export
 * only components (react-refresh lint rule).
 */
import type { Category, SourceId } from '../../../shared/search';

/** How a category is presented in tabs, section headings, badges and the home screen. */
export interface CategoryMeta {
  /** Plural label for tabs and section headings, e.g. "Docs". */
  label: string;
  /** Singular label for the badge on a result card, e.g. "Doc". */
  singular: string;
  /** One-line description under section headings and on the home screen. */
  description: string;
}

/** Metadata for every category. Typed as a full Record, so a new category can't be forgotten. */
export const CATEGORY_META: Record<Category, CategoryMeta> = {
  docs: { label: 'Docs', singular: 'Doc', description: 'Official documentation and guides' },
  videos: { label: 'Videos', singular: 'Video', description: 'Tutorials and talks' },
  articles: { label: 'Articles', singular: 'Article', description: 'Blog posts and write-ups' },
  qa: { label: 'Q&A', singular: 'Q&A', description: 'Community questions and answers' },
};

/** Order of the category tabs and of the sections on the "All" tab. */
export const CATEGORY_ORDER: readonly Category[] = ['docs', 'videos', 'articles', 'qa'];

/** User-facing source names, used in the source status notice. */
export const SOURCE_LABELS: Record<SourceId, string> = {
  tavily: 'Web search',
  youtube: 'YouTube',
  stackexchange: 'Stack Overflow',
};
