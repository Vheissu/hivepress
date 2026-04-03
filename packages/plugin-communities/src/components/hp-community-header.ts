import { bindable, resolve } from 'aurelia';
import { IHiveService, IAuthService } from '@hivepress/core';
import type { Community } from '@hivepress/core';

export class HpCommunityHeader {
  private readonly hiveService: IHiveService = resolve(IHiveService);
  private readonly authService: IAuthService = resolve(IAuthService);

  @bindable() community!: Community;

  isSubscribed: boolean = false;
  isSubscribing: boolean = false;
  activeSort: string = 'trending';

  get subscriberCount(): string {
    const count = this.community?.subscribers ?? 0;
    if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
    if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
    return count.toString();
  }

  get communityInitials(): string {
    const title = this.community?.title ?? '';
    return title
      .split(' ')
      .map((w) => w[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  }

  get teamLeaders(): { name: string; role: string }[] {
    return (this.community?.team ?? [])
      .filter((m) => m.role === 'owner' || m.role === 'admin')
      .map((m) => ({ name: m.name, role: m.role }));
  }

  async binding(): Promise<void> {
    // Check if current user is subscribed
    if (this.authService.isLoggedIn && this.authService.currentUser) {
      try {
        const subs = await this.hiveService.getSubscribedCommunities(
          this.authService.currentUser.name,
        );
        this.isSubscribed = subs.some(
          (s) => s.communityName === this.community.name,
        );
      } catch {
        // Silently fail
      }
    }
  }

  async toggleSubscription(): Promise<void> {
    if (!this.authService.isLoggedIn || !this.authService.currentUser) return;

    this.isSubscribing = true;
    try {
      const username = this.authService.currentUser.name;
      const action = this.isSubscribed ? 'unsubscribe' : 'subscribe';
      const json = JSON.stringify([
        action,
        { community: this.community.name },
      ]);

      await this.hiveService.broadcastCustomJson(
        'community',
        json,
        [],
        [username],
      );

      this.isSubscribed = !this.isSubscribed;
    } catch (err) {
      console.error('Failed to toggle subscription:', err);
    } finally {
      this.isSubscribing = false;
    }
  }

  setSort(sort: string): void {
    this.activeSort = sort;
  }
}
