// @vitest-environment node
/** Unit tests for the text and URL sanitising helpers (server/text.ts). */
import { describe, expect, it } from 'vitest';
import { decodeEntities, hostnameOf, isSafeHttpUrl, toSnippet } from './text.js';

// Named, decimal and hex entities; unknown entities stay unchanged.
describe('decodeEntities', () => {
  it('decodes named and numeric entities', () => {
    expect(decodeEntities('Tom &amp; Jerry &#39;s &#x27;s &quot;x&quot; &unknown;')).toBe(
      `Tom & Jerry 's 's "x" &unknown;`,
    );
  });
});

// HTML and markdown stripping, word-boundary truncation, missing input.
describe('toSnippet', () => {
  it('strips HTML and markdown and collapses whitespace', () => {
    expect(toSnippet('<p>Hello   <b>world</b></p>\n## Title')).toBe('Hello world Title');
  });

  it('truncates long text at a word boundary', () => {
    const snippet = toSnippet('word '.repeat(100), 50);
    // 50 characters at most, plus the ellipsis.
    expect(snippet.length).toBeLessThanOrEqual(51);
    expect(snippet.endsWith('…')).toBe(true);
  });

  it('returns an empty string for missing input', () => {
    expect(toSnippet(undefined)).toBe('');
  });
});

// Display hostname and the http(s)-only link check.
describe('URL helpers', () => {
  it('extracts the hostname without www', () => {
    expect(hostnameOf('https://www.outsystems.com/forums')).toBe('outsystems.com');
  });

  it('only allows http and https links', () => {
    expect(isSafeHttpUrl('https://example.com')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('nope')).toBe(false);
  });
});
