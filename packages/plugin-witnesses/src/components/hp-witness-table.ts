import { resolve } from 'aurelia';
import { IHiveService, IAuthService } from '@hivepress/core';
import type { Witness } from '@hivepress/core';

interface WitnessRow extends Witness {
  rank: number;
  isVoted: boolean;
  isVoting: boolean;
  votesFormatted: string;
  priceFeed: string;
  lastBlock: string;
  isDisabled: boolean;
}

export class HpWitnessTable {
  private readonly hiveService: IHiveService = resolve(IHiveService);
  private readonly authService: IAuthService = resolve(IAuthService);

  witnesses: WitnessRow[] = [];
  userVotes: string[] = [];
  isLoading: boolean = true;
  error: string = '';
  searchQuery: string = '';

  get filteredWitnesses(): WitnessRow[] {
    if (!this.searchQuery.trim()) return this.witnesses;
    const query = this.searchQuery.toLowerCase();
    return this.witnesses.filter((w) =>
      w.owner.toLowerCase().includes(query),
    );
  }

  get votesUsed(): number {
    return this.userVotes.length;
  }

  get votesRemaining(): number {
    return 30 - this.votesUsed;
  }

  async binding(): Promise<void> {
    await this.loadWitnesses();
  }

  async loadWitnesses(): Promise<void> {
    this.isLoading = true;
    this.error = '';

    try {
      const [witnesses, userVotes] = await Promise.all([
        this.hiveService.getWitnessesByVote(undefined, 100),
        this.authService.isLoggedIn && this.authService.currentUser
          ? this.hiveService.getWitnessVotes(this.authService.currentUser.name)
          : Promise.resolve([] as string[]),
      ]);

      this.userVotes = userVotes;

      // Detect disabled witnesses by signing key
      const DISABLED_KEY = 'STM1111111111111111111111111111111114T1Anm';

      this.witnesses = witnesses.map((w, index) => {
        const votes = BigInt(w.votes);
        const votesInMVests = Number(votes / BigInt(1_000_000_000_000)) / 1_000;

        // Parse price feed
        const basePrice = parseFloat(w.hbd_exchange_rate.base.split(' ')[0] || '0');
        const quotePrice = parseFloat(w.hbd_exchange_rate.quote.split(' ')[0] || '1');
        const priceFeed = quotePrice > 0 ? `$${(basePrice / quotePrice).toFixed(3)}` : 'N/A';

        return {
          ...w,
          rank: index + 1,
          isVoted: userVotes.includes(w.owner),
          isVoting: false,
          votesFormatted: `${votesInMVests.toFixed(1)}M`,
          priceFeed,
          lastBlock: w.last_confirmed_block_num.toLocaleString(),
          isDisabled: w.signing_key === DISABLED_KEY,
        };
      });
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to load witnesses.';
    } finally {
      this.isLoading = false;
    }
  }

  async toggleVote(witness: WitnessRow): Promise<void> {
    if (!this.authService.isLoggedIn || !this.authService.currentUser) return;
    if (witness.isVoting) return;

    // Check vote limit
    if (!witness.isVoted && this.votesUsed >= 30) return;

    witness.isVoting = true;

    try {
      const username = this.authService.currentUser.name;
      const approve = !witness.isVoted;

      await this.hiveService.broadcastWitnessVote(username, witness.owner, approve);

      witness.isVoted = approve;
      if (approve) {
        this.userVotes = [...this.userVotes, witness.owner];
      } else {
        this.userVotes = this.userVotes.filter((v) => v !== witness.owner);
      }
    } catch (err) {
      console.error('Failed to vote for witness:', err);
    } finally {
      witness.isVoting = false;
    }
  }

  formatTimeAgo(dateStr: string): string {
    const date = new Date(dateStr + 'Z');
    const now = Date.now();
    const diffMs = now - date.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);

    if (diffHours < 1) return `${Math.floor(diffMs / (1000 * 60))}m ago`;
    if (diffHours < 24) return `${Math.floor(diffHours)}h ago`;
    if (diffHours < 720) return `${Math.floor(diffHours / 24)}d ago`;
    return `${Math.floor(diffHours / 720)}mo ago`;
  }
}
