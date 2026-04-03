import { bindable } from 'aurelia';

export class HpVoteButton {
  @bindable votes: number = 0;
  @bindable payout: string = '$0.00';
  @bindable voted: boolean = false;
  @bindable direction: 'up' | 'down' = 'up';

  isAnimating: boolean = false;

  get iconName(): string {
    return this.direction === 'up' ? 'expand_less' : 'expand_more';
  }

  get activeClass(): string {
    if (this.voted) {
      return this.direction === 'up' ? 'text-primary' : 'text-secondary';
    }
    return 'text-on-surface-variant';
  }

  vote(): void {
    this.isAnimating = true;
    this.voted = !this.voted;
    if (this.voted) {
      this.votes += 1;
    } else {
      this.votes -= 1;
    }
    setTimeout(() => {
      this.isAnimating = false;
    }, 300);
  }
}
