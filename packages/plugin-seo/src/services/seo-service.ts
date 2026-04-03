/**
 * SeoService manages document meta tags, Open Graph, Twitter Cards,
 * and JSON-LD structured data for improved search engine visibility.
 */
export class SeoService {
  private titleTemplate: string = '%s | HivePress';
  private defaultDescription: string =
    'A self-hosted frontend for the Hive blockchain. Read, write, and engage with decentralized content.';
  private defaultImage: string = '';
  private twitterHandle: string = '';
  private twitterCardType: string = 'summary_large_image';
  private enableJsonLd: boolean = true;
  private organizationName: string = 'HivePress';
  private organizationLogo: string = '';
  private siteUrl: string = '';

  /** Map of meta tag name/property -> element for quick lookups */
  private managedMeta: Map<string, HTMLMetaElement> = new Map();
  private jsonLdScript: HTMLScriptElement | null = null;

  /** Initialize defaults from page context */
  setDefaults(): void {
    this.siteUrl = window.location.origin;
    this.setMeta('description', this.defaultDescription);
    this.setOpenGraph('og:site_name', this.organizationName);
    this.setOpenGraph('og:type', 'website');
    this.setOpenGraph('og:url', this.siteUrl);
    if (this.defaultImage) {
      this.setOpenGraph('og:image', this.defaultImage);
    }
    if (this.twitterHandle) {
      this.setMeta('twitter:site', this.twitterHandle);
    }
    this.setMeta('twitter:card', this.twitterCardType);
  }

  /** Configure the service with settings */
  configure(options: {
    titleTemplate?: string;
    defaultDescription?: string;
    defaultImage?: string;
    twitterHandle?: string;
    twitterCardType?: string;
    enableJsonLd?: boolean;
    organizationName?: string;
    organizationLogo?: string;
  }): void {
    if (options.titleTemplate) this.titleTemplate = options.titleTemplate;
    if (options.defaultDescription) this.defaultDescription = options.defaultDescription;
    if (options.defaultImage) this.defaultImage = options.defaultImage;
    if (options.twitterHandle) this.twitterHandle = options.twitterHandle;
    if (options.twitterCardType) this.twitterCardType = options.twitterCardType;
    if (options.enableJsonLd !== undefined) this.enableJsonLd = options.enableJsonLd;
    if (options.organizationName) this.organizationName = options.organizationName;
    if (options.organizationLogo) this.organizationLogo = options.organizationLogo;
  }

  // ─── Page-Level SEO ────────────────────────────────────────────────────────

  /** Update meta tags for a route change */
  updateForRoute(data: {
    path?: string;
    title?: string;
    description?: string;
    image?: string;
    type?: string;
    author?: string;
  }): void {
    const title = data.title
      ? this.titleTemplate.replace('%s', data.title)
      : this.organizationName;
    document.title = title;

    const description = data.description || this.defaultDescription;
    this.setMeta('description', description);

    // Open Graph
    this.setOpenGraph('og:title', title);
    this.setOpenGraph('og:description', description);
    this.setOpenGraph('og:url', `${this.siteUrl}${data.path ?? ''}`);
    this.setOpenGraph('og:type', data.type ?? 'website');

    if (data.image) {
      this.setOpenGraph('og:image', data.image);
    } else if (this.defaultImage) {
      this.setOpenGraph('og:image', this.defaultImage);
    }

    // Twitter Card
    this.setMeta('twitter:title', title);
    this.setMeta('twitter:description', description);
    if (data.image) {
      this.setMeta('twitter:image', data.image);
    }

    // Canonical URL
    this.setCanonical(`${this.siteUrl}${data.path ?? ''}`);
  }

  /** Update meta tags for a post detail page */
  updateForPost(data: {
    title?: string;
    body?: string;
    author?: string;
    image?: string;
    tags?: string[];
    permlink?: string;
    created?: string;
  }): void {
    const title = data.title
      ? this.titleTemplate.replace('%s', data.title)
      : this.organizationName;
    document.title = title;

    // Extract description from body (first 160 chars, stripped of markdown)
    const description = data.body
      ? this.stripMarkdown(data.body).substring(0, 160)
      : this.defaultDescription;

    this.setMeta('description', description);
    this.setMeta('author', data.author ?? '');

    if (data.tags?.length) {
      this.setMeta('keywords', data.tags.join(', '));
    }

    // Open Graph - Article type
    this.setOpenGraph('og:title', data.title ?? '');
    this.setOpenGraph('og:description', description);
    this.setOpenGraph('og:type', 'article');
    if (data.author) {
      this.setOpenGraph('article:author', data.author);
    }
    if (data.created) {
      this.setOpenGraph('article:published_time', data.created);
    }
    if (data.tags?.length) {
      // Only the first tag as article:section
      this.setOpenGraph('article:section', data.tags[0]);
      data.tags.forEach((tag) => this.setOpenGraph(`article:tag:${tag}`, tag));
    }
    if (data.image) {
      this.setOpenGraph('og:image', data.image);
      this.setMeta('twitter:image', data.image);
    }

    // Twitter Card
    this.setMeta('twitter:title', data.title ?? '');
    this.setMeta('twitter:description', description);

    // JSON-LD - Article
    if (this.enableJsonLd && data.title) {
      this.setJsonLd({
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: data.title,
        description,
        author: {
          '@type': 'Person',
          name: data.author ?? '',
        },
        datePublished: data.created ?? '',
        image: data.image ?? '',
        publisher: {
          '@type': 'Organization',
          name: this.organizationName,
          logo: this.organizationLogo
            ? {
                '@type': 'ImageObject',
                url: this.organizationLogo,
              }
            : undefined,
        },
      });
    }
  }

  /** Update meta tags for a user profile page */
  updateForProfile(data: {
    username?: string;
    about?: string;
    avatar?: string;
  }): void {
    const title = data.username
      ? this.titleTemplate.replace('%s', `@${data.username}`)
      : this.organizationName;
    document.title = title;

    const description = data.about || `Profile of @${data.username} on ${this.organizationName}`;
    this.setMeta('description', description);

    this.setOpenGraph('og:title', title);
    this.setOpenGraph('og:description', description);
    this.setOpenGraph('og:type', 'profile');
    if (data.username) {
      this.setOpenGraph('profile:username', data.username);
    }
    if (data.avatar) {
      this.setOpenGraph('og:image', data.avatar);
      this.setMeta('twitter:image', data.avatar);
    }

    // JSON-LD - Person
    if (this.enableJsonLd && data.username) {
      this.setJsonLd({
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: data.username,
        description: data.about ?? '',
        image: data.avatar ?? '',
        url: `${this.siteUrl}/@${data.username}`,
      });
    }
  }

  /** Update meta tags for a community page */
  updateForCommunity(data: {
    name?: string;
    title?: string;
    about?: string;
    avatar?: string;
  }): void {
    const displayTitle = data.title ?? data.name ?? '';
    const title = this.titleTemplate.replace('%s', displayTitle);
    document.title = title;

    const description = data.about || `${displayTitle} community on ${this.organizationName}`;
    this.setMeta('description', description);

    this.setOpenGraph('og:title', title);
    this.setOpenGraph('og:description', description);
    this.setOpenGraph('og:type', 'website');
    if (data.avatar) {
      this.setOpenGraph('og:image', data.avatar);
    }

    // JSON-LD - Organization
    if (this.enableJsonLd && data.name) {
      this.setJsonLd({
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: displayTitle,
        description: data.about ?? '',
        image: data.avatar ?? '',
        url: `${this.siteUrl}/c/${data.name}`,
      });
    }
  }

  // ─── Meta Tag Helpers ──────────────────────────────────────────────────────

  /** Set a <meta name="..."> tag */
  setMeta(name: string, content: string): void {
    const key = `name:${name}`;
    let meta = this.managedMeta.get(key);

    if (!meta) {
      meta = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null ?? undefined;
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', name);
        document.head.appendChild(meta);
      }
      this.managedMeta.set(key, meta!);
    }

    meta!.setAttribute('content', content);
  }

  /** Set a <meta property="og:..."> tag */
  setOpenGraph(property: string, content: string): void {
    const key = `property:${property}`;
    let meta = this.managedMeta.get(key);

    if (!meta) {
      meta = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null ?? undefined;
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('property', property);
        document.head.appendChild(meta);
      }
      this.managedMeta.set(key, meta!);
    }

    meta!.setAttribute('content', content);
  }

  /** Set the canonical URL */
  setCanonical(url: string): void {
    let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }

  /** Set JSON-LD structured data */
  setJsonLd(data: Record<string, unknown>): void {
    if (!this.enableJsonLd) return;

    if (this.jsonLdScript) {
      this.jsonLdScript.textContent = JSON.stringify(data);
    } else {
      this.jsonLdScript = document.createElement('script');
      this.jsonLdScript.setAttribute('type', 'application/ld+json');
      this.jsonLdScript.setAttribute('id', 'hp-seo-jsonld');
      this.jsonLdScript.textContent = JSON.stringify(data);
      document.head.appendChild(this.jsonLdScript);
    }
  }

  /** Remove all managed meta tags and JSON-LD */
  cleanup(): void {
    for (const meta of this.managedMeta.values()) {
      meta.remove();
    }
    this.managedMeta.clear();

    if (this.jsonLdScript) {
      this.jsonLdScript.remove();
      this.jsonLdScript = null;
    }

    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.remove();
  }

  // ─── Utility ───────────────────────────────────────────────────────────────

  /** Strip markdown formatting from text */
  private stripMarkdown(text: string): string {
    return text
      .replace(/#{1,6}\s/g, '') // Headers
      .replace(/\*{1,3}(.*?)\*{1,3}/g, '$1') // Bold/italic
      .replace(/_{1,3}(.*?)_{1,3}/g, '$1') // Bold/italic underscores
      .replace(/~~(.*?)~~/g, '$1') // Strikethrough
      .replace(/`{1,3}[^`]*`{1,3}/g, '') // Code
      .replace(/!\[.*?\]\(.*?\)/g, '') // Images
      .replace(/\[([^\]]*)\]\(.*?\)/g, '$1') // Links (keep text)
      .replace(/^\s*[-*+]\s/gm, '') // Unordered lists
      .replace(/^\s*\d+\.\s/gm, '') // Ordered lists
      .replace(/^\s*>\s/gm, '') // Blockquotes
      .replace(/---+/g, '') // Horizontal rules
      .replace(/\n{2,}/g, ' ') // Multiple newlines
      .replace(/\n/g, ' ') // Single newlines
      .trim();
  }
}
