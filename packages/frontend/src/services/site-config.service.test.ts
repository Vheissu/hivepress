import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SiteConfigService } from './site-config.service';

function createStorageMock() {
  const store = new Map<string, string>();

  return {
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      store.delete(key);
    }),
    clear: vi.fn(() => {
      store.clear();
    }),
  };
}

describe('SiteConfigService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('merges local and server config, then persists the result', async () => {
    const localStorageMock = createStorageMock();
    localStorageMock.setItem(
      'hp_site_config',
      JSON.stringify({
        siteName: 'Local HivePress',
        postsPerPage: 10,
      }),
    );

    vi.stubGlobal('localStorage', localStorageMock);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          siteDescription: 'Server-backed config',
          footerLinks: [{ label: 'Docs', url: '/docs' }],
        }),
      }),
    );

    const service = new SiteConfigService();
    await service.loadConfig();

    expect(service.config.siteName).toBe('Local HivePress');
    expect(service.config.postsPerPage).toBe(10);
    expect(service.config.siteDescription).toBe('Server-backed config');
    expect(service.footerLinks).toEqual([{ label: 'Docs', url: '/docs' }]);
    expect(localStorageMock.setItem).toHaveBeenCalled();
    expect(service.isLoaded).toBe(true);
  });

  it('supports legacy wrapped config payloads without throwing', async () => {
    vi.stubGlobal('localStorage', createStorageMock());
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          config: {
            siteName: 'Wrapped HivePress',
          },
        }),
      }),
    );

    const service = new SiteConfigService();
    await service.loadConfig();

    expect(service.siteName).toBe('Wrapped HivePress');
  });
});
