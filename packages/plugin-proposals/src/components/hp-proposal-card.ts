import { bindable, resolve } from 'aurelia';
import { IHiveService, IAuthService } from '@hivepress/core';
import type { Proposal } from '@hivepress/core';

export class HpProposalCard {
  private readonly hiveService: IHiveService = resolve(IHiveService);
  private readonly authService: IAuthService = resolve(IAuthService);

  @bindable() proposal!: Proposal;
  @bindable() isVoted: boolean = false;

  isVoting: boolean = false;

  get dailyPayFormatted(): string {
    return this.proposal?.daily_pay ?? '0.000 HBD';
  }

  get dailyPayAmount(): number {
    return parseFloat(this.proposal?.daily_pay?.split(' ')[0] ?? '0');
  }

  get totalVotesFormatted(): string {
    const votes = BigInt(this.proposal?.total_votes ?? '0');
    const mvests = Number(votes / BigInt(1_000_000_000_000)) / 1_000;
    if (mvests >= 1_000) return `${(mvests / 1_000).toFixed(1)}B`;
    return `${mvests.toFixed(1)}M`;
  }

  get statusColor(): string {
    switch (this.proposal?.status) {
      case 'active':
        return 'bg-success/10 text-success';
      case 'inactive':
        return 'bg-surface-container-high text-on-surface-variant';
      case 'expired':
        return 'bg-error/10 text-error';
      case 'votable':
        return 'bg-primary-fixed text-primary';
      default:
        return 'bg-surface-container-high text-on-surface-variant';
    }
  }

  get statusDotClass(): string {
    switch (this.proposal?.status) {
      case 'active':
        return 'status-dot-active';
      case 'expired':
        return 'status-dot-expired';
      default:
        return 'status-dot-inactive';
    }
  }

  get startDateFormatted(): string {
    return this.formatDate(this.proposal?.start_date ?? '');
  }

  get endDateFormatted(): string {
    return this.formatDate(this.proposal?.end_date ?? '');
  }

  get durationDays(): number {
    if (!this.proposal?.start_date || !this.proposal?.end_date) return 0;
    const start = new Date(this.proposal.start_date + 'Z').getTime();
    const end = new Date(this.proposal.end_date + 'Z').getTime();
    return Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  }

  get totalBudget(): string {
    const total = this.dailyPayAmount * this.durationDays;
    if (total >= 1_000) return `${(total / 1_000).toFixed(1)}K HBD`;
    return `${total.toFixed(0)} HBD`;
  }

  async toggleVote(): Promise<void> {
    if (!this.authService.isLoggedIn || !this.authService.currentUser) return;
    if (this.isVoting) return;

    this.isVoting = true;
    try {
      const username = this.authService.currentUser.name;
      await this.hiveService.broadcastProposalVote(
        username,
        [this.proposal.proposal_id],
        !this.isVoted,
      );
      this.isVoted = !this.isVoted;
    } catch (err) {
      console.error('Failed to vote on proposal:', err);
    } finally {
      this.isVoting = false;
    }
  }

  private formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr + 'Z');
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
}
