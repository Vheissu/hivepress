import { bindable } from 'aurelia';

export class HpUserAvatar {
  @bindable username: string = '';
  @bindable size: 'sm' | 'md' | 'lg' | 'xl' = 'md';
  @bindable reputation: string | number = '';
  @bindable showBadge: boolean = false;

  get avatarUrl(): string {
    return this.username ? `https://images.hive.blog/u/${this.username}/avatar` : '';
  }

  get sizeClass(): string {
    switch (this.size) {
      case 'sm': return 'w-6 h-6';
      case 'md': return 'w-9 h-9';
      case 'lg': return 'w-14 h-14';
      case 'xl': return 'w-20 h-20';
      default: return 'w-9 h-9';
    }
  }

  get badgeSizeClass(): string {
    switch (this.size) {
      case 'sm': return 'text-[8px] px-1';
      case 'md': return 'text-[10px] px-1.5';
      case 'lg': return 'text-xs px-1.5';
      case 'xl': return 'text-xs px-2';
      default: return 'text-[10px] px-1.5';
    }
  }

  get repDisplay(): string {
    if (!this.reputation) return '';
    const rep = typeof this.reputation === 'string' ? parseInt(this.reputation, 10) : this.reputation;
    if (rep === 0) return '25';
    if (rep < 1000000000) return Math.round(rep).toString();
    const neg = rep < 0;
    const absRep = Math.abs(rep);
    let log = Math.log10(absRep);
    if (isNaN(log)) log = 0;
    log = Math.max(log - 9, 0);
    const out = (neg ? -1 : 1) * log * 9 + 25;
    return Math.round(out).toString();
  }
}
