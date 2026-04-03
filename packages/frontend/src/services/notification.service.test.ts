import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationService } from './notification.service';

function createStorageMock(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));

  return {
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      store.delete(key);
    }),
    clear: vi.fn(() => {
      store.clear();
    }),
  };
}

describe('NotificationService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes backend notification payloads and tracks unread counts', async () => {
    vi.stubGlobal('localStorage', createStorageMock({ hp_auth_token: 'jwt-token' }));
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          unreadCount: 1,
          notifications: [
            {
              id: 'notif-1',
              type: 'reply',
              actor: 'alice',
              target_author: 'bob',
              target_permlink: 'hello-world',
              created_at: '2026-04-03T08:00:00.000Z',
              read: 0,
            },
          ],
        }),
      }),
    );

    const service = new NotificationService();
    const notifications = await service.getNotifications(25);

    expect(notifications).toHaveLength(1);
    expect(notifications[0]).toMatchObject({
      actor: 'alice',
      from: 'alice',
      targetAuthor: 'bob',
      targetPermlink: 'hello-world',
      read: false,
    });
    expect(notifications[0].message).toContain('@alice');
    expect(service.unreadCount).toBe(1);
  });

  it('marks notifications as read locally after a successful API call', async () => {
    vi.stubGlobal('localStorage', createStorageMock({ hp_auth_token: 'jwt-token' }));
    vi.stubGlobal(
      'fetch',
      vi.fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            unreadCount: 1,
            notifications: [
              {
                id: 'notif-2',
                type: 'mention',
                actor: 'carol',
                created_at: '2026-04-03T09:00:00.000Z',
                read: false,
              },
            ],
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true }),
        }),
    );

    const service = new NotificationService();
    await service.getNotifications();
    await service.markRead('notif-2');

    expect(service.notifications[0].read).toBe(true);
    expect(service.unreadCount).toBe(0);
  });
});
