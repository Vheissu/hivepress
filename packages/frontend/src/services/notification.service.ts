export interface Notification {
  id: string;
  type: 'vote' | 'reply' | 'mention' | 'follow' | 'reblog' | 'transfer' | 'delegation';
  actor: string;
  from: string;
  message: string;
  url?: string;
  targetAuthor?: string;
  targetPermlink?: string;
  timestamp: string;
  read: boolean;
}

export class NotificationService {
  notifications: Notification[] = [];
  unreadCount: number = 0;
  private pollInterval: ReturnType<typeof setInterval> | null = null;

  startPolling(usernameOrInterval?: string | number, intervalMs: number = 60000): void {
    const resolvedInterval =
      typeof usernameOrInterval === 'number' ? usernameOrInterval : intervalMs;

    this.stopPolling();
    this.fetchNotifications();
    this.pollInterval = setInterval(() => {
      this.fetchNotifications();
    }, resolvedInterval);
  }

  stopPolling(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  }

  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('hp_auth_token');
    if (!token) {
      return {};
    }

    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  }

  private buildFallbackMessage(type: Notification['type'], actor: string): string {
    const safeActor = actor ? `@${actor}` : 'Someone';

    switch (type) {
      case 'reply':
        return `${safeActor} replied to your post`;
      case 'mention':
        return `${safeActor} mentioned you`;
      case 'vote':
        return `${safeActor} voted on your post`;
      case 'follow':
        return `${safeActor} started following you`;
      case 'reblog':
        return `${safeActor} reblogged your post`;
      case 'transfer':
        return `${safeActor} sent you a transfer`;
      case 'delegation':
        return `${safeActor} delegated HP to you`;
      default:
        return `${safeActor} sent you a transfer`;
    }
  }

  private normalizeNotification(raw: any): Notification {
    const actor = raw.actor ?? raw.from ?? '';
    const timestamp = raw.created_at ?? raw.timestamp ?? new Date().toISOString();

    return {
      id: String(raw.id),
      type: raw.type,
      actor,
      from: actor,
      message: raw.message ?? this.buildFallbackMessage(raw.type, actor),
      url: raw.url,
      targetAuthor: raw.target_author,
      targetPermlink: raw.target_permlink,
      timestamp,
      read: Boolean(raw.read),
    };
  }

  async getNotifications(limit: number = 50): Promise<Notification[]> {
    const response = await fetch(`/api/notifications?limit=${limit}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      if (response.status === 401) {
        this.clearAll();
        return [];
      }

      throw new Error('Failed to load notifications');
    }

    const data = await response.json();
    const notifications = Array.isArray(data.notifications)
      ? data.notifications.map((notification: any) => this.normalizeNotification(notification))
      : [];

    this.notifications = notifications;
    this.unreadCount =
      typeof data.unreadCount === 'number'
        ? data.unreadCount
        : notifications.filter((notification) => !notification.read).length;

    return notifications;
  }

  async fetchNotifications(): Promise<void> {
    try {
      await this.getNotifications(50);
    } catch {
      // Silently fail - notifications are non-critical
    }
  }

  async markRead(id: string): Promise<void> {
    const response = await fetch('/api/notifications/read', {
      method: 'POST',
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ids: [id] }),
    });

    if (!response.ok && response.status !== 401) {
      throw new Error('Failed to mark notification as read');
    }

    const notification = this.notifications.find(n => n.id === id);
    if (notification) {
      notification.read = true;
      this.unreadCount = this.notifications.filter(n => !n.read).length;
    }
  }

  async markAllRead(): Promise<void> {
    const response = await fetch('/api/notifications/read', {
      method: 'POST',
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ all: true }),
    });

    if (!response.ok && response.status !== 401) {
      throw new Error('Failed to mark notifications as read');
    }

    this.notifications.forEach(n => { n.read = true; });
    this.unreadCount = 0;
  }

  clearAll(): void {
    this.notifications = [];
    this.unreadCount = 0;
  }
}
