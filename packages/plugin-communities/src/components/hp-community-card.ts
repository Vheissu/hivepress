import { bindable, resolve } from 'aurelia';
import { IRouter } from '@aurelia/router';
import type { Community } from '@hivepress/core';

export class HpCommunityCard {
  private readonly router = resolve(IRouter);

  @bindable() community!: Community;

  get subscriberCount(): string {
    const count = this.community?.subscribers ?? 0;
    if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
    if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
    return count.toString();
  }

  get authorCount(): string {
    const count = this.community?.num_authors ?? 0;
    if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
    return count.toString();
  }

  get pendingPayout(): string {
    const amount = this.community?.sum_pending ?? 0;
    if (amount >= 1_000) return `$${(amount / 1_000).toFixed(1)}K`;
    return `$${amount.toFixed(0)}`;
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

  navigateToCommunity(): void {
    this.router.load(`/c/${this.community.name}`);
  }
}
