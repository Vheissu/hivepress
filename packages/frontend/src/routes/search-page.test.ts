import { describe, expect, it } from 'vitest';
import { getSearchQueryFromLocation } from './search-page';

describe('getSearchQueryFromLocation', () => {
  it('reads the q query parameter from the URL search string', () => {
    expect(getSearchQueryFromLocation('?q=hive')).toBe('hive');
  });

  it('falls back when the URL search string does not include q', () => {
    expect(getSearchQueryFromLocation('', 'fallback')).toBe('fallback');
  });

  it('trims surrounding whitespace from the resolved query', () => {
    expect(getSearchQueryFromLocation('?q=%20hive%20')).toBe('hive');
  });
});
