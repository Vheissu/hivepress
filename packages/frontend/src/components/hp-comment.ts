import { bindable, resolve } from 'aurelia';
import { IRouter } from '@aurelia/router';

export interface CommentData {
  author: string;
  permlink: string;
  body: string;
  created: string;
  net_votes: number;
  children: number;
  author_reputation: string;
  replies?: CommentData[];
}

export class HpComment {
  @bindable comment: CommentData | null = null;
  @bindable depth: number = 0;

  private readonly router: IRouter = resolve(IRouter);

  showReplyForm: boolean = false;
  replyBody: string = '';

  get authorAvatar(): string {
    return this.comment ? `https://images.hive.blog/u/${this.comment.author}/avatar` : '';
  }

  get timeAgo(): string {
    if (!this.comment?.created) return '';
    const date = new Date(this.comment.created + 'Z');
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours < 1) return 'just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  }

  get renderedBody(): string {
    if (!this.comment?.body) return '';
    // Simple markdown-to-text for comments
    return this.comment.body
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code class="bg-surface-container-low px-1 rounded text-sm font-mono">$1</code>')
      .replace(/@([\w.-]+)/g, '<a href="/@$1" class="text-primary font-medium">@$1</a>')
      .replace(/\n/g, '<br/>');
  }

  toggleReply(): void {
    this.showReplyForm = !this.showReplyForm;
  }

  submitReply(): void {
    // Would broadcast via auth service
    this.replyBody = '';
    this.showReplyForm = false;
  }

  navigateToAuthor(): void {
    if (this.comment) {
      this.router.load(`/@${this.comment.author}`);
    }
  }
}
