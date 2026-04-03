import { resolve } from 'aurelia';
import { IRouteViewModel, Params, RouteNode } from '@aurelia/router';
import { HiveService } from '../services/hive.service';

interface WitnessDisplay {
  owner: string;
  rank: number;
  votes: string;
  missedBlocks: number;
  feedPrice: string;
  version: string;
  isVoted: boolean;
}

export class WitnessesPage implements IRouteViewModel {
  private readonly hiveService: HiveService = resolve(HiveService);

  witnesses: WitnessDisplay[] = [];
  isLoading: boolean = true;

  async loading(params: Params, next: RouteNode): Promise<void> {
    this.isLoading = true;
    try {
      const raw = await this.hiveService.getWitnesses(50);
      this.witnesses = raw.map((w: any, i: number) => ({
        owner: w.owner,
        rank: i + 1,
        votes: this.formatVotes(w.votes),
        missedBlocks: w.total_missed || 0,
        feedPrice: w.hbd_exchange_rate?.base || 'N/A',
        version: w.running_version || 'N/A',
        isVoted: false,
      }));
    } catch (error) {
      console.error('Failed to load witnesses:', error);
    } finally {
      this.isLoading = false;
    }
  }

  formatVotes(votes: string): string {
    const v = parseInt(votes, 10);
    if (isNaN(v)) return '0';
    const tv = v / 1e12;
    if (tv >= 1000) return `${(tv / 1000).toFixed(1)}T`;
    return `${tv.toFixed(1)}B`;
  }

  toggleVote(witness: WitnessDisplay): void {
    witness.isVoted = !witness.isVoted;
  }
}

export default WitnessesPage;
