import { resolve } from 'aurelia';
import { IAuthService } from '@hivepress/core';
import {
  HiveEngineService,
  type HiveEngineToken,
  type HiveEngineMarket,
} from '../services/hive-engine-service.js';

interface EnrichedToken extends HiveEngineToken {
  market: HiveEngineMarket | null;
  totalBalance: number;
  hiveValue: number;
}

export class HpHiveEngineWallet {
  private readonly authService: IAuthService = resolve(IAuthService);
  private readonly heService: HiveEngineService = new HiveEngineService();

  tokens: EnrichedToken[] = [];
  isLoading: boolean = true;
  error: string = '';
  searchQuery: string = '';
  sortBy: 'value' | 'name' | 'balance' = 'value';
  hideSmallBalances: boolean = true;

  get filteredTokens(): EnrichedToken[] {
    let result = [...this.tokens];

    // Filter by search
    if (this.searchQuery.trim()) {
      const query = this.searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          t.symbol.toLowerCase().includes(query) ||
          t.name.toLowerCase().includes(query),
      );
    }

    // Filter small balances
    if (this.hideSmallBalances) {
      result = result.filter((t) => t.totalBalance > 0.001);
    }

    // Sort
    switch (this.sortBy) {
      case 'value':
        result.sort((a, b) => b.hiveValue - a.hiveValue);
        break;
      case 'name':
        result.sort((a, b) => a.symbol.localeCompare(b.symbol));
        break;
      case 'balance':
        result.sort((a, b) => b.totalBalance - a.totalBalance);
        break;
    }

    return result;
  }

  get totalHiveValue(): number {
    return this.tokens.reduce((sum, t) => sum + t.hiveValue, 0);
  }

  get tokenCount(): number {
    return this.tokens.filter((t) => t.totalBalance > 0.001).length;
  }

  async binding(): Promise<void> {
    if (!this.authService.isLoggedIn || !this.authService.currentUser) {
      this.isLoading = false;
      return;
    }

    await this.loadTokens();
  }

  async loadTokens(): Promise<void> {
    this.isLoading = true;
    this.error = '';

    try {
      const username = this.authService.currentUser!.name;
      const balances = await this.heService.getBalances(username);

      // Enrich tokens with market data
      const enriched: EnrichedToken[] = [];

      for (const token of balances) {
        const totalBalance =
          parseFloat(token.balance) +
          parseFloat(token.stake) -
          parseFloat(token.pendingUnstake);

        if (totalBalance <= 0 && this.hideSmallBalances) continue;

        let market: HiveEngineMarket | null = null;
        let hiveValue = 0;

        try {
          market = await this.heService.getMarketData(token.symbol);
          if (market) {
            hiveValue = totalBalance * parseFloat(market.lastPrice);
          }
        } catch {
          // Market data not available for all tokens
        }

        enriched.push({
          ...token,
          market,
          totalBalance,
          hiveValue,
        });
      }

      this.tokens = enriched;
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to load tokens.';
    } finally {
      this.isLoading = false;
    }
  }

  setSortBy(sort: 'value' | 'name' | 'balance'): void {
    this.sortBy = sort;
  }

  toggleSmallBalances(): void {
    this.hideSmallBalances = !this.hideSmallBalances;
  }

  formatBalance(amount: string | number, precision: number = 3): string {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(num) || num === 0) return '0';
    return num.toLocaleString(undefined, {
      minimumFractionDigits: Math.min(precision, 3),
      maximumFractionDigits: Math.min(precision, 8),
    });
  }

  formatHiveValue(value: number): string {
    if (value < 0.001) return '< 0.001';
    return value.toLocaleString(undefined, {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    });
  }

  formatPriceChange(change: string): string {
    const num = parseFloat(change);
    if (isNaN(num)) return '0%';
    const sign = num >= 0 ? '+' : '';
    return `${sign}${num.toFixed(2)}%`;
  }

  isPriceUp(change: string): boolean {
    return parseFloat(change) >= 0;
  }
}
