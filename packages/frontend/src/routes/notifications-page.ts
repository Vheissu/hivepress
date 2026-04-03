import { resolve } from 'aurelia';
import { IRouter } from '@aurelia/router';
import { NotificationService, type Notification } from '../services/notification.service';
import { AuthService } from '../services/auth.service';

export class NotificationsPage {
  private readonly notificationService: NotificationService = resolve(NotificationService);
  private readonly router: IRouter = resolve(IRouter);
  private readonly authService: AuthService = resolve(AuthService);

  isLoading: boolean = true;
  errorMessage: string = '';

  get notifications(): Notification[] {
    return this.notificationService.notifications;
  }

  get unreadCount(): number {
    return this.notificationService.unreadCount;
  }

  get isLoggedIn(): boolean {
    return this.authService.isAuthenticated;
  }

  async binding(): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';

    try {
      await this.notificationService.fetchNotifications();
    } catch (error) {
      this.errorMessage =
        error instanceof Error ? error.message : 'Failed to load notifications.';
    } finally {
      this.isLoading = false;
    }
  }

  async markAllRead(): Promise<void> {
    try {
      await this.notificationService.markAllRead();
    } catch (error) {
      this.errorMessage =
        error instanceof Error ? error.message : 'Failed to mark notifications as read.';
    }
  }

  async openNotification(notification: Notification): Promise<void> {
    if (!notification.read) {
      try {
        await this.notificationService.markRead(notification.id);
      } catch {
        // Keep navigation responsive even if the read call fails.
      }
    }

    if (notification.targetAuthor && notification.targetPermlink) {
      this.router.load(`/@${notification.targetAuthor}/${notification.targetPermlink}`);
      return;
    }

    if (notification.url) {
      this.router.load(notification.url);
      return;
    }

    if (notification.type === 'follow') {
      this.router.load(`/@${notification.actor}`);
    }
  }

  getIcon(type: string): string {
    switch (type) {
      case 'vote': return 'thumb_up';
      case 'reply': return 'reply';
      case 'mention': return 'alternate_email';
      case 'follow': return 'person_add';
      case 'reblog': return 'repeat';
      case 'transfer': return 'payments';
      default: return 'notifications';
    }
  }

  getIconColor(type: string): string {
    switch (type) {
      case 'vote': return 'text-primary';
      case 'reply': return 'text-primary-container';
      case 'mention': return 'text-tertiary';
      case 'follow': return 'text-success';
      case 'reblog': return 'text-primary-light';
      case 'transfer': return 'text-tertiary';
      default: return 'text-on-surface-variant';
    }
  }

  formatTime(timestamp: string): string {
    return new Date(timestamp).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }
}

export default NotificationsPage;
