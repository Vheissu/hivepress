import { bindable } from 'aurelia';

export class HpSkeleton {
  @bindable type: 'post-card' | 'text' | 'avatar' | 'line' | 'block' = 'line';
  @bindable count: number = 1;

  get items(): number[] {
    return Array.from({ length: this.count }, (_, i) => i);
  }
}
