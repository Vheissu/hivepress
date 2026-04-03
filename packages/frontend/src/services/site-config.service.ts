export interface SiteConfig {
  siteName: string;
  siteDescription: string;
  siteLogo?: string;
  hiveNodes: string[];
  defaultTag: string;
  postsPerPage: number;
  enableDarkMode: boolean;
  enableNotifications: boolean;
  beneficiaryAccount: string;
  beneficiaryWeight: number;
  footerLinks: { label: string; url: string }[];
}

const DEFAULT_CONFIG: SiteConfig = {
  siteName: 'HivePress',
  siteDescription: 'A modern Hive blockchain frontend',
  hiveNodes: [
    'https://api.hive.blog',
    'https://api.deathwing.me',
    'https://anyx.io',
  ],
  defaultTag: '',
  postsPerPage: 20,
  enableDarkMode: false,
  enableNotifications: true,
  beneficiaryAccount: 'hivepress',
  beneficiaryWeight: 500,
  footerLinks: [
    { label: 'Terms', url: '/terms' },
    { label: 'Privacy', url: '/privacy' },
    { label: 'API', url: '/api' },
    { label: 'Nodes', url: '/nodes' },
  ],
};

export class SiteConfigService {
  config: SiteConfig = { ...DEFAULT_CONFIG };
  isLoaded: boolean = false;

  async loadConfig(): Promise<void> {
    try {
      const stored = localStorage.getItem('hp_site_config');
      if (stored) {
        const parsed = JSON.parse(stored);
        this.config = { ...DEFAULT_CONFIG, ...parsed };
      }
    } catch {
      // Use defaults
    }

    try {
      const response = await fetch('/api/config');
      if (response.ok) {
        const payload = await response.json();
        const serverConfig =
          payload && typeof payload === 'object' && 'config' in payload
            ? payload.config
            : payload;

        this.config = { ...this.config, ...serverConfig };
        localStorage.setItem('hp_site_config', JSON.stringify(this.config));
      }
    } catch {
      // Use local config
    }

    this.isLoaded = true;
  }

  updateConfig(partial: Partial<SiteConfig>): void {
    this.config = { ...this.config, ...partial };
    localStorage.setItem('hp_site_config', JSON.stringify(this.config));
  }

  get siteName(): string {
    return this.config.siteName;
  }

  get postsPerPage(): number {
    return this.config.postsPerPage;
  }

  get footerLinks(): { label: string; url: string }[] {
    return this.config.footerLinks;
  }
}
