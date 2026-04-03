import { bindable } from 'aurelia';
import type { HiveEngineToken, HiveEngineMarket } from '../services/hive-engine-service.js';

export class HpHiveEngineBalanceCard {
  @bindable() token!: HiveEngineToken;
  @bindable() market: HiveEngineMarket | null = null;
  @bindable() hiveUsdPrice: number = 0;

  get totalBalance(): number {
    return (
      parseFloat(this.token?.balance ?? '0') +
      parseFloat(this.token?.stake ?? '0')
    );
  }

  get liquidBalance(): string {
    const amount = parseFloat(this.token?.balance ?? '0');
    return this.formatAmount(amount);
  }

  get stakedBalance(): string {
    const amount = parseFloat(this.token?.stake ?? '0');
    return this.formatAmount(amount);
  }

  get hasStake(): boolean {
    return parseFloat(this.token?.stake ?? '0') > 0;
  }

  get hiveValue(): number {
    if (!this.market) return 0;
    return this.totalBalance * parseFloat(this.market.lastPrice);
  }

  get usdValue(): number {
    return this.hiveValue * this.hiveUsdPrice;
  }

  get priceChangePercent(): string {
    if (!this.market) return '0';
    return this.market.priceChangePercent;
  }

  get isPriceUp(): boolean {
    return parseFloat(this.priceChangePercent) >= 0;
  }

  get lastPrice(): string {
    if (!this.market) return 'N/A';
    return parseFloat(this.market.lastPrice).toFixed(8);
  }

  private formatAmount(amount: number): string {
    if (amount === 0) return '0';
    const precision = this.token?.precision ?? 3;
    return amount.toLocaleString(undefined, {
      minimumFractionDigits: Math.min(precision, 3),
      maximumFractionDigits: Math.min(precision, 8),
    });
  }
}
