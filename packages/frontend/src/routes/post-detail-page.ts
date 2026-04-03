import { resolve } from 'aurelia';
import { IRouteViewModel, Params, RouteNode } from '@aurelia/router';
import { HiveService, type HivePost } from '../services/hive.service';
import { MarkdownService } from '../services/markdown.service';

export class PostDetailPage implements IRouteViewModel {
  private readonly hiveService: HiveService = resolve(HiveService);
  private readonly markdownService: MarkdownService = resolve(MarkdownService);

  post: HivePost | null = null;
  replies: HivePost[] = [];
  renderedBody: string = '';
  isLoading: boolean = true;
  commentBody: string = '';

  username: string = '';
  permlink: string = '';

  get authorAvatar(): string {
    return this.post ? `https://images.hive.blog/u/${this.post.author}/avatar` : '';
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
    return this.hiveService.formatReputation(this.post.author_reputation).toString();
  }

  get communityTag(): string {
    return this.post?.community_title || '';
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
    if (diffDays < 30) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  get readingTime(): string {
    if (!this.post?.body) return '1 min read';
    const words = this.post.body.split(/\s+/).length;
    const minutes = Math.ceil(words / 200);
    return `${minutes} min read`;
  }

  get tableOfContents(): { text: string; level: number }[] {
    if (!this.post?.body) return [];
    const headings: { text: string; level: number }[] = [];
    const regex = /^(#{1,3})\s+(.+)$/gm;
    let match;
    while ((match = regex.exec(this.post.body)) !== null) {
      headings.push({
        level: match[1].length,
        text: match[2].trim(),
      });
    }
    return headings;
  }

  async loading(params: Params, next: RouteNode): Promise<void> {
    this.username = params.username as string;
    this.permlink = params.permlink as string;
    await this.loadPost();
  }

  async loadPost(): Promise<void> {
    this.isLoading = true;
    try {
      this.post = await this.hiveService.getPost(this.username, this.permlink);
      if (this.post) {
        this.renderedBody = this.markdownService.render(this.post.body);
        this.replies = await this.hiveService.getPostReplies(this.username, this.permlink);
      }
    } catch (error) {
      console.error('Failed to load post:', error);
    } finally {
      this.isLoading = false;
    }
  }

  submitComment(): void {
    if (!this.commentBody.trim()) return;
    // Would use auth service to broadcast
    this.commentBody = '';
  }
}

export default PostDetailPage;
