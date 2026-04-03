import type { IContainer } from 'aurelia';
import type {
  IHivePressPlugin,
  IPluginManifest,
  IPluginContext,
  IPluginSettingsDefinition,
} from '@hivepress/core';
import { SeoService } from './services/seo-service.js';

/**
 * SEO Plugin
 *
 * Manages meta tags, Open Graph, Twitter Cards, and structured
 * data (JSON-LD) for improved search engine visibility.
 */
export class SeoPlugin implements IHivePressPlugin {
  readonly manifest: IPluginManifest = {
    id: 'hivepress-seo',
    name: 'SEO',
    version: '0.1.0',
    author: 'HivePress',
    description:
      'Manages meta tags, Open Graph, Twitter Cards, and JSON-LD structured data for search engine optimization.',
    minCoreVersion: '0.1.0',
    categories: ['seo', 'admin'],
  };

  private seoService: SeoService | null = null;

  register(_container: IContainer): void {}

  activate(context: IPluginContext): void {
    this.seoService = new SeoService();

    // Set default site-level meta
    context.hooks.addAction('app:ready', () => {
      this.seoService?.setDefaults();
    });

    // Update meta tags on route change
    context.hooks.addAction('route:changed', (payload: unknown) => {
      const data = payload as {
        path?: string;
        title?: string;
        description?: string;
        image?: string;
        type?: string;
        author?: string;
      };
      if (this.seoService && data) {
        this.seoService.updateForRoute(data);
      }
    });

    // Update meta tags when a post is loaded
    context.hooks.addAction('post:loaded', (payload: unknown) => {
      const data = payload as {
        title?: string;
        body?: string;
        author?: string;
        image?: string;
        tags?: string[];
        permlink?: string;
        created?: string;
      };
      if (this.seoService && data) {
        this.seoService.updateForPost(data);
      }
    });

    // Update meta tags when a profile is loaded
    context.hooks.addAction('profile:loaded', (payload: unknown) => {
      const data = payload as {
        username?: string;
        about?: string;
        avatar?: string;
      };
      if (this.seoService && data) {
        this.seoService.updateForProfile(data);
      }
    });

    // Update meta tags when a community is loaded
    context.hooks.addAction('community:loaded', (payload: unknown) => {
      const data = payload as {
        name?: string;
        title?: string;
        about?: string;
        avatar?: string;
      };
      if (this.seoService && data) {
        this.seoService.updateForCommunity(data);
      }
    });
  }

  deactivate(_context: IPluginContext): void {
    if (this.seoService) {
      this.seoService.cleanup();
      this.seoService = null;
    }
  }

  getSettings(): IPluginSettingsDefinition {
    return {
      sections: [
        {
          id: 'seo-general',
          label: 'General SEO',
          fields: [
            {
              id: 'site-title-template',
              label: 'Title Template',
              type: 'text',
              defaultValue: '%s | HivePress',
              description: 'Template for page titles. Use %s for the page name.',
            },
            {
              id: 'default-description',
              label: 'Default Meta Description',
              type: 'textarea',
              defaultValue: 'A self-hosted frontend for the Hive blockchain. Read, write, and engage with decentralized content.',
              description: 'Default description used when page-specific description is not available.',
            },
            {
              id: 'default-og-image',
              label: 'Default OG Image URL',
              type: 'text',
              defaultValue: '',
              description: 'Default Open Graph image used when no specific image is available.',
            },
          ],
        },
        {
          id: 'seo-social',
          label: 'Social Cards',
          fields: [
            {
              id: 'twitter-handle',
              label: 'Twitter/X Handle',
              type: 'text',
              defaultValue: '',
              description: 'Your site\'s Twitter/X handle (e.g., @hivepress).',
            },
            {
              id: 'twitter-card-type',
              label: 'Twitter Card Type',
              type: 'select',
              defaultValue: 'summary_large_image',
              options: [
                { label: 'Summary', value: 'summary' },
                { label: 'Summary (Large Image)', value: 'summary_large_image' },
              ],
              description: 'The type of Twitter Card to generate.',
            },
          ],
        },
        {
          id: 'seo-structured-data',
          label: 'Structured Data',
          fields: [
            {
              id: 'enable-json-ld',
              label: 'Enable JSON-LD',
              type: 'boolean',
              defaultValue: true,
              description: 'Add JSON-LD structured data to pages for rich search results.',
            },
            {
              id: 'organization-name',
              label: 'Organization Name',
              type: 'text',
              defaultValue: 'HivePress',
              description: 'Organization name used in structured data.',
            },
            {
              id: 'organization-logo',
              label: 'Organization Logo URL',
              type: 'text',
              defaultValue: '',
              description: 'Logo URL used in structured data.',
            },
          ],
        },
      ],
    };
  }
}

export default SeoPlugin;
