import { resolve } from 'aurelia';
import { IRouter } from '@aurelia/router';
import { INotificationService, IAuthService } from '@hivepress/core';
import type { HiveNotification } from '@hivepress/core';

export class HpNotificationList {
  private readonly router = resolve(IRouter);
  private readonly notificationService: INotificationService = resolve(INotificationService);
  private readonly authService: IAuthService = resolve(IAuthService);

  notifications: HiveNotification[] = [];
  isLoading: boolean = true;
  error: string = '';
  activeFilter: string = 'all';

  readonly filters = [
    { id: 'all', label: 'All' },
    { id: 'reply', label: 'Replies' },
    { id: 'mention', label: 'Mentions' },
    { id: 'vote', label: 'Votes' },
    { id: 'reblog', label: 'Reblogs' },
    { id: 'follow', label: 'Follows' },
    { id: 'transfer', label: 'Transfers' },
  ];

  get filteredNotifications(): HiveNotification[] {
    if (this.activeFilter === 'all') return this.notifications;
    return this.notifications.filter((n) => n.type === this.activeFilter);
  }

  get unreadCount(): number {
    return this.notifications.filter((n) => !n.read).length;
  }

  async binding(): Promise<void> {
    if (!this.authService.isLoggedIn) {
      this.isLoading = false;
      return;
    }

    await this.loadNotifications();
  }

  async loadNotifications(): Promise<void> {
    this.isLoading = true;
    this.error = '';

    try {
      this.notifications = await this.notificationService.getNotifications(100);
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to load notifications.';
    } finally {
      this.isLoading = false;
    }
  }

  async markAllRead(): Promise<void> {
    try {
      await this.notificationService.markAllRead();
      this.notifications = this.notifications.map((n) => ({ ...n, read: true }));
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  }

  async markRead(notification: HiveNotification): Promise<void> {
    if (notification.read) return;
    try {
      await this.notificationService.markRead(notification.id);
      notification.read = true;
    } catch {
      // Silently fail
    }
  }

  setFilter(filter: string): void {
    this.activeFilter = filter;
  }

  getNotificationIcon(type: string): string {
    const icons: Record<string, string> = {
      reply: 'reply',
      mention: 'alternate_email',
      vote: 'thumb_up',
      reblog: 'repeat',
      follow: 'person_add',
      transfer: 'payments',
      delegation: 'handshake',
    };
    return icons[type] ?? 'notifications';
  }

  getNotificationMessage(notification: HiveNotification): string {
    const messages: Record<string, string> = {
      reply: `@${notification.actor} replied to your post`,
      mention: `@${notification.actor} mentioned you`,
      vote: `@${notification.actor} upvoted your post`,
      reblog: `@${notification.actor} reblogged your post`,
      follow: `@${notification.actor} started following you`,
      transfer: `@${notification.actor} sent you a transfer`,
      delegation: `@${notification.actor} delegated HP to you`,
    };
    return messages[notification.type] ?? `Activity from @${notification.actor}`;
  }

  formatTimeAgo(dateStr: string): string {
    const date = new Date(dateStr);
    const now = Date.now();
    const diffMs = now - date.getTime();
    const minutes = Math.floor(diffMs / (1000 * 60));
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 30) return `${days}d ago`;
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  navigateToPost(notification: HiveNotification): void {
    this.markRead(notification);
    if (notification.target_author && notification.target_permlink) {
      this.router.load(`/@${notification.target_author}/${notification.target_permlink}`);
    } else if (notification.type === 'follow') {
      this.router.load(`/@${notification.actor}`);
    }
  }
}
