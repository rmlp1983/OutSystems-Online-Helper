// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { validateQuery } from './validation.js';

describe('validateQuery', () => {
  it('normalises valid queries', () => {
    expect(validateQuery('  How   do Aggregates WORK ')).toEqual({
      ok: true,
      query: 'how do aggregates work',
    });
  });

  it.each([null, '', ' ', 'a'])('rejects too-short input %j', (input) => {
    expect(validateQuery(input).ok).toBe(false);
  });

  it('rejects overly long input', () => {
    expect(validateQuery('x'.repeat(201)).ok).toBe(false);
  });
});
