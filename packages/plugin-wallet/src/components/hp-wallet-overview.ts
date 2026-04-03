import { bindable, resolve } from 'aurelia';
import { IHiveService, IAuthService } from '@hivepress/core';
import type { VestingDelegation, AccountHistoryEntry } from '@hivepress/core';
import { WalletService, type WalletData } from '../services/wallet-service.js';

export class HpWalletOverview {
  private readonly hiveService: IHiveService = resolve(IHiveService);
  private readonly authService: IAuthService = resolve(IAuthService);
  private walletService: WalletService = new WalletService(this.hiveService);

  @bindable() username: string = '';

  // ─── State ─────────────────────────────────────────────────────────────────
  walletData: WalletData | null = null;
  delegations: VestingDelegation[] = [];
  transactions: AccountHistoryEntry[] = [];
  isLoading: boolean = true;
  error: string = '';

  // ─── Modals ────────────────────────────────────────────────────────────────
  showTransferModal: boolean = false;
  showPowerModal: boolean = false;
  showDelegationModal: boolean = false;
  powerAction: 'up' | 'down' = 'up';

  // ─── Tab State ─────────────────────────────────────────────────────────────
  activeTab: 'balances' | 'delegations' | 'history' = 'balances';

  get resolvedUsername(): string {
    return this.username || this.authService.currentUser?.name || '';
  }

  get isOwnWallet(): boolean {
    return this.resolvedUsername === this.authService.currentUser?.name;
  }

  async binding(): Promise<void> {
    await this.loadWalletData();
  }

  async loadWalletData(): Promise<void> {
    const user = this.resolvedUsername;
    if (!user) {
      this.error = 'No user specified. Please log in or navigate to a user wallet.';
      this.isLoading = false;
      return;
    }

    this.isLoading = true;
    this.error = '';

    try {
      const [walletData, delegations, transactions] = await Promise.all([
        this.walletService.getWalletData(user),
        this.walletService.getDelegations(user),
        this.walletService.getTransactionHistory(user, 50),
      ]);

      this.walletData = walletData;
      this.delegations = delegations;
      this.transactions = transactions.reverse(); // Newest first
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to load wallet data.';
    } finally {
      this.isLoading = false;
    }
  }

  // ─── Actions ───────────────────────────────────────────────────────────────

  async claimRewards(): Promise<void> {
    if (!this.walletData || !this.isOwnWallet) return;

    try {
      const { account, rewardHive, rewardHBD, rewardVests } = this.walletData;
      await this.hiveService.broadcastClaimRewards(
        account.name,
        rewardHive.formatted,
        rewardHBD.formatted,
        rewardVests.formatted,
      );
      // Reload data after claiming
      await this.loadWalletData();
    } catch (err) {
      console.error('Failed to claim rewards:', err);
    }
  }

  openTransferModal(): void {
    this.showTransferModal = true;
  }

  closeTransferModal(): void {
    this.showTransferModal = false;
  }

  openPowerUpModal(): void {
    this.powerAction = 'up';
    this.showPowerModal = true;
  }

  openPowerDownModal(): void {
    this.powerAction = 'down';
    this.showPowerModal = true;
  }

  closePowerModal(): void {
    this.showPowerModal = false;
  }

  openDelegationModal(): void {
    this.showDelegationModal = true;
  }

  closeDelegationModal(): void {
    this.showDelegationModal = false;
  }

  setActiveTab(tab: 'balances' | 'delegations' | 'history'): void {
    this.activeTab = tab;
  }

  // ─── Formatters ────────────────────────────────────────────────────────────

  formatUsd(amount: number): string {
    return this.walletService.formatUsd(amount);
  }

  formatHive(amount: number, symbol: string = 'HIVE'): string {
    return this.walletService.formatHive(amount, symbol);
  }

  getOperationLabel(op: [string, Record<string, unknown>]): string {
    return this.walletService.getOperationLabel(op);
  }

  getOperationIcon(opType: string): string {
    return this.walletService.getOperationIcon(opType);
  }

  formatDate(dateStr: string): string {
    const date = new Date(dateStr + 'Z');
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  formatDateTime(dateStr: string): string {
    const date = new Date(dateStr + 'Z');
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  delegationHiveAmount(vests: string): string {
    if (!this.walletData) return '0 HP';
    const vestAmount = parseFloat(vests.split(' ')[0] || '0');
    const hp = this.walletService.vestsToHive(
      vestAmount,
      this.walletData.totalVestingFundHive,
      this.walletData.totalVestingShares,
    );
    return this.formatHive(hp, 'HP');
  }
}
