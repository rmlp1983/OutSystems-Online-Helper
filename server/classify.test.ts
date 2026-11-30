// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { classifyUrl } from './classify.js';

describe('classifyUrl', () => {
  it.each([
    ['https://success.outsystems.com/documentation/11/developing_an_application/', 'docs'],
    ['https://www.outsystems.com/tk/docs/aggregates', 'docs'],
    ['https://learn.outsystems.com/training/journeys/web-developer-662', 'docs'],
    ['https://www.outsystems.com/forums/discussion/12345/pagination/', 'qa'],
    ['https://stackoverflow.com/questions/123/outsystems-aggregate', 'qa'],
    ['https://www.youtube.com/watch?v=abc123def45', 'videos'],
    ['https://medium.com/@someone/outsystems-tips', 'articles'],
    ['https://dev.to/x/outsystems-architecture', 'articles'],
  ])('%s → %s', (url, expected) => {
    expect(classifyUrl(url)).toBe(expected);
  });

  it('treats invalid URLs as articles', () => {
    expect(classifyUrl('not a url')).toBe('articles');
  });
});
