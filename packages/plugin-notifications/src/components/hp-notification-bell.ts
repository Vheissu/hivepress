import { resolve } from 'aurelia';
import { IRouter } from '@aurelia/router';
import { INotificationService, IAuthService } from '@hivepress/core';

export class HpNotificationBell {
  private readonly router = resolve(IRouter);
  private readonly notificationService: INotificationService = resolve(INotificationService);
  private readonly authService: IAuthService = resolve(IAuthService);

  get unreadCount(): number {
    return this.notificationService.unreadCount;
  }

  get hasUnread(): boolean {
    return this.unreadCount > 0;
  }

  get displayCount(): string {
    if (this.unreadCount > 99) return '99+';
    return this.unreadCount.toString();
  }

  get isLoggedIn(): boolean {
    return this.authService.isLoggedIn;
  }

  async binding(): Promise<void> {
    // Start polling for notifications if logged in
    if (this.authService.isLoggedIn) {
      this.notificationService.startPolling(60_000);
    }
  }

  detaching(): void {
    this.notificationService.stopPolling();
  }

  navigateToNotifications(): void {
    this.router.load('/notifications');
  }
}
