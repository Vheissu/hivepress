import { bindable, resolve } from 'aurelia';
import { IRouter } from '@aurelia/router';

export interface PostCardData {
  author: string;
  permlink: string;
  title: string;
  body: string;
  created: string;
  net_votes: number;
  children: number;
  pending_payout_value: string;
  total_payout_value: string;
  curator_payout_value: string;
  author_reputation: string;
  community_title?: string;
  json_metadata: string;
  reblogged_by?: string[];
}

export class HpPostCard {
  @bindable post: PostCardData | null = null;

  private readonly router: IRouter = resolve(IRouter);

  get authorAvatar(): string {
    return this.post ? `https://images.hive.blog/u/${this.post.author}/avatar` : '';
  }

  get excerpt(): string {
    if (!this.post?.body) return '';
    const stripped = this.post.body
      .replace(/!\[.*?\]\(.*?\)/g, '')
      .replace(/\[.*?\]\(.*?\)/g, '')
      .replace(/<[^>]*>/g, '')
      .replace(/[#*_~`>]/g, '')
      .replace(/\n+/g, ' ')
      .trim();
    return stripped.length > 200 ? stripped.substring(0, 200) + '...' : stripped;
  }

  get thumbnail(): string | null {
    if (!this.post?.json_metadata) return null;
    try {
      const meta = JSON.parse(this.post.json_metadata);
      if (meta.image && meta.image.length > 0) {
        return meta.image[0];
      }
    } catch {
      // ignore
    }
    return null;
  }

  get payout(): string {
    if (!this.post) return '$0.00';
    const pending = parseFloat(this.post.pending_payout_value?.split(' ')[0] || '0');
    const paid = parseFloat(this.post.total_payout_value?.split(' ')[0] || '0') +
                 parseFloat(this.post.curator_payout_value?.split(' ')[0] || '0');
    const total = pending > 0 ? pending : paid;
    return `$${total.toFixed(2)}`;
  }

  get reputation(): string {
    if (!this.post?.author_reputation) return '25';
    const rep = parseInt(this.post.author_reputation, 10);
    if (rep === 0) return '25';
    const neg = rep < 0;
    const absRep = Math.abs(rep);
    let log = Math.log10(absRep);
    if (isNaN(log)) log = 0;
    log = Math.max(log - 9, 0);
    const out = (neg ? -1 : 1) * log * 9 + 25;
    return Math.round(out).toString();
  }

  get timeAgo(): string {
    if (!this.post?.created) return '';
    const date = new Date(this.post.created + 'Z');
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours < 1) return 'just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return `${Math.floor(diffDays / 7)}w ago`;
  }

  get reblogCount(): number {
    return this.post?.reblogged_by?.length || 0;
  }

  get communityTag(): string {
    return this.post?.community_title || '';
  }

  navigateToPost(): void {
    if (this.post) {
      this.router.load(`/@${this.post.author}/${this.post.permlink}`);
    }
  }

  navigateToAuthor(event: Event): void {
    event.stopPropagation();
    if (this.post) {
      this.router.load(`/@${this.post.author}`);
    }
  }
}
