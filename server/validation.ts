/**
 * Validation of the `q` query parameter for `/api/search`.
 *
 * Uses the shared `normalizeQuery` and length limits from `shared/search.ts`,
 * the same ones the client's search bar applies, so the normalised query can
 * also serve as the cache key. Requests can still come from anywhere (for
 * example a hand-edited `?q=` link), so the server validates again.
 */
import { QUERY_MAX_LENGTH, QUERY_MIN_LENGTH, normalizeQuery } from '../shared/search.js';

/** Result of `validateQuery`: the normalised query, or a user-facing error message. */
export type QueryValidation = { ok: true; query: string } | { ok: false; message: string };

/**
 * Normalises and validates a raw query.
 *
 * Lengths are checked after normalisation, so surrounding or repeated
 * whitespace doesn't count.
 *
 * @param raw Value of `?q=`; `null` when the parameter is missing.
 * @returns `{ ok: true, query }` with the normalised query, or `{ ok: false, message }`.
 */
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
