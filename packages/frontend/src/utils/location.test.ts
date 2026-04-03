import { describe, expect, it } from 'vitest';
import { normalizeAppLocation, toAbsoluteAppUrl } from './location';

describe('normalizeAppLocation', () => {
  it('preserves the root path', () => {
    expect(normalizeAppLocation('/')).toBe('/');
  });

  it('removes trailing slashes from nested routes', () => {
    expect(normalizeAppLocation('/communities/', '?q=hive', '#top')).toBe('/communities?q=hive#top');
  });
});

describe('toAbsoluteAppUrl', () => {
  it('normalizes app-relative links to root-absolute URLs', () => {
    expect(toAbsoluteAppUrl('terms', 'http://127.0.0.1:3000')).toBe('http://127.0.0.1:3000/terms');
    expect(toAbsoluteAppUrl('/privacy', 'http://127.0.0.1:3000')).toBe('http://127.0.0.1:3000/privacy');
  });

  it('preserves fully-qualified URLs', () => {
    expect(toAbsoluteAppUrl('https://hive.io/docs', 'http://127.0.0.1:3000')).toBe('https://hive.io/docs');
  });
});
