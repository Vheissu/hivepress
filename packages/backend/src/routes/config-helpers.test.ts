import { describe, expect, it } from 'vitest';
import {
  parseStoredValue,
  serializeConfigValue,
  updateConfigSchema,
} from './config-helpers.js';

describe('config helpers', () => {
  it('parses JSON-backed config values into structured data', () => {
    expect(parseStoredValue('{"siteName":"HivePress","footerLinks":["/terms"]}')).toEqual({
      siteName: 'HivePress',
      footerLinks: ['/terms'],
    });
    expect(parseStoredValue('true')).toBe(true);
    expect(parseStoredValue('42')).toBe(42);
  });

  it('falls back to raw strings when a stored value is not JSON', () => {
    expect(parseStoredValue('HivePress')).toBe('HivePress');
  });

  it('accepts nested JSON-serializable config payloads', () => {
    const payload = {
      siteName: 'HivePress',
      postsPerPage: 20,
      footerLinks: [
        { label: 'Terms', url: '/terms' },
        { label: 'Privacy', url: '/privacy' },
      ],
      theme: {
        colors: {
          primary: '#123456',
        },
      },
    };

    expect(updateConfigSchema.parse(payload)).toEqual(payload);
    expect(parseStoredValue(serializeConfigValue(payload))).toEqual(payload);
  });
});
