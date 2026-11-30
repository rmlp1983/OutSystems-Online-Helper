import { QUERY_MAX_LENGTH, QUERY_MIN_LENGTH, normalizeQuery } from '../shared/search.js';

export type QueryValidation = { ok: true; query: string } | { ok: false; message: string };

export function validateQuery(raw: string | null | undefined): QueryValidation {
  const query = normalizeQuery(raw ?? '');
  if (query.length < QUERY_MIN_LENGTH) {
    return { ok: false, message: `Type at least ${QUERY_MIN_LENGTH} characters.` };
  }
  if (query.length > QUERY_MAX_LENGTH) {
    return { ok: false, message: `Keep your question under ${QUERY_MAX_LENGTH} characters.` };
  }
  // Control characters have no place in a search query.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(query)) {
    return { ok: false, message: 'The question contains unsupported characters.' };
  }
  return { ok: true, query };
}
