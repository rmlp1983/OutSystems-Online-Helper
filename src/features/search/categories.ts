import type { Category, SourceId } from '../../../shared/search';

export interface CategoryMeta {
  label: string;
  singular: string;
  description: string;
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  docs: { label: 'Docs', singular: 'Doc', description: 'Official documentation and guides' },
  videos: { label: 'Videos', singular: 'Video', description: 'Tutorials and talks' },
  articles: { label: 'Articles', singular: 'Article', description: 'Blog posts and write-ups' },
  qa: { label: 'Q&A', singular: 'Q&A', description: 'Community questions and answers' },
};

export const CATEGORY_ORDER: readonly Category[] = ['docs', 'videos', 'articles', 'qa'];

export const SOURCE_LABELS: Record<SourceId, string> = {
  tavily: 'Web search',
  youtube: 'YouTube',
  stackexchange: 'Stack Overflow',
};
