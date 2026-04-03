import type {
  IHiveService,
  HiveAccount,
  DynamicGlobalProperties,
  MedianPrice,
  VestingDelegation,
  AccountHistoryEntry,
} from '@hivepress/core';

/** Parsed balance structure */
export interface ParsedBalance {
  amount: number;
  symbol: string;
  formatted: string;
}

/** Wallet overview data */
export interface WalletData {
  account: HiveAccount;
  hiveBalance: ParsedBalance;
  hbdBalance: ParsedBalance;
  hivePower: ParsedBalance;
  savingsHive: ParsedBalance;
  savingsHBD: ParsedBalance;
  effectiveHivePower: number;
  delegatedHivePower: number;
  receivedHivePower: number;
  estimatedAccountValue: number;
  hiveUsdPrice: number;
  vestingHive: number;
  totalVestingFundHive: number;
  totalVestingShares: number;
  rewardHive: ParsedBalance;
  rewardHBD: ParsedBalance;
  rewardVests: ParsedBalance;
  hasUnclaimedRewards: boolean;
  votingPower: number;
  downvotePower: number;
  resourceCredits: number;
}

/**
 * WalletService wraps IHiveService wallet methods and provides
 * higher-level data transformations for the wallet UI.
 */
export class WalletService {
  constructor(private readonly hiveService: IHiveService) {}

  /** Parse a HIVE/HBD balance string like "1.234 HIVE" */
  parseBalance(balanceStr: string): ParsedBalance {
    const parts = balanceStr.split(' ');
    const amount = parseFloat(parts[0] || '0');
    const symbol = parts[1] || 'HIVE';
    return {
      amount,
      symbol,
      formatted: `${amount.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })} ${symbol}`,
    };
  }

  /** Convert VESTS to HIVE Power */
  vestsToHive(
    vests: number,
    totalVestingFundHive: number,
    totalVestingShares: number,
  ): number {
    if (totalVestingShares === 0) return 0;
    return (vests / totalVestingShares) * totalVestingFundHive;
  }

  /** Calculate the current voting power percentage (0-100) */
  calculateVotingPower(account: HiveAccount): number {
    const lastVoteTime = new Date(account.last_vote_time + 'Z').getTime();
    const now = Date.now();
    const secondsSinceLastVote = (now - lastVoteTime) / 1000;
    const currentMana = account.voting_manabar.current_mana;
    const maxMana = parseFloat(account.vesting_shares) * 1_000_000;
    if (maxMana === 0) return 100;

    const regeneratedMana = (secondsSinceLastVote * maxMana) / (5 * 24 * 60 * 60);
    const totalMana = Math.min(currentMana + regeneratedMana, maxMana);
    return Math.min(100, (totalMana / maxMana) * 100);
  }

  /** Calculate USD price of HIVE from median price */
  calculateHivePrice(medianPrice: MedianPrice): number {
    const base = parseFloat(medianPrice.base.split(' ')[0] || '0');
    const quote = parseFloat(medianPrice.quote.split(' ')[0] || '1');
    return quote > 0 ? base / quote : 0;
  }

  /** Build a complete wallet data snapshot */
  async getWalletData(username: string): Promise<WalletData> {
    const [account, globalProps, medianPrice] = await Promise.all([
      this.hiveService.getAccount(username),
      this.hiveService.getDynamicGlobalProperties(),
      this.hiveService.getCurrentMedianHistoryPrice(),
    ]);

    const hiveBalance = this.parseBalance(account.balance);
    const hbdBalance = this.parseBalance(account.hbd_balance);
    const savingsHive = this.parseBalance(account.savings_balance);
    const savingsHBD = this.parseBalance(account.savings_hbd_balance);
    const rewardHive = this.parseBalance(account.reward_hive_balance);
    const rewardHBD = this.parseBalance(account.reward_hbd_balance);
    const rewardVests = this.parseBalance(account.reward_vesting_balance);

    const totalVestingFundHive = parseFloat(globalProps.total_vesting_fund_hive.split(' ')[0] || '0');
    const totalVestingShares = parseFloat(globalProps.total_vesting_shares.split(' ')[0] || '0');

    const ownVests = parseFloat(account.vesting_shares.split(' ')[0] || '0');
    const delegatedVests = parseFloat(account.delegated_vesting_shares.split(' ')[0] || '0');
    const receivedVests = parseFloat(account.received_vesting_shares.split(' ')[0] || '0');

    const ownHP = this.vestsToHive(ownVests, totalVestingFundHive, totalVestingShares);
    const delegatedHP = this.vestsToHive(delegatedVests, totalVestingFundHive, totalVestingShares);
    const receivedHP = this.vestsToHive(receivedVests, totalVestingFundHive, totalVestingShares);
    const effectiveHP = ownHP - delegatedHP + receivedHP;

    const hiveUsdPrice = this.calculateHivePrice(medianPrice);

    // Estimate total account value in USD
    const hiveValueUsd = hiveBalance.amount * hiveUsdPrice;
    const hpValueUsd = ownHP * hiveUsdPrice;
    const savingsHiveUsd = savingsHive.amount * hiveUsdPrice;
    const hbdValueUsd = hbdBalance.amount; // HBD pegged at ~$1
    const savingsHbdUsd = savingsHBD.amount;

    const estimatedAccountValue =
      hiveValueUsd + hpValueUsd + savingsHiveUsd + hbdValueUsd + savingsHbdUsd;

    const hasUnclaimedRewards =
      rewardHive.amount > 0 || rewardHBD.amount > 0 || rewardVests.amount > 0;

    const votingPower = this.calculateVotingPower(account);

    return {
      account,
      hiveBalance,
      hbdBalance,
      hivePower: {
        amount: ownHP,
        symbol: 'HP',
        formatted: `${ownHP.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })} HP`,
      },
      savingsHive,
      savingsHBD,
      effectiveHivePower: effectiveHP,
      delegatedHivePower: delegatedHP,
      receivedHivePower: receivedHP,
      estimatedAccountValue,
      hiveUsdPrice,
      vestingHive: ownHP,
      totalVestingFundHive,
      totalVestingShares,
      rewardHive,
      rewardHBD,
      rewardVests,
      hasUnclaimedRewards,
      votingPower,
      downvotePower: 100, // Simplified
      resourceCredits: 100, // Simplified
    };
  }

  /** Get vesting delegations for a user */
  async getDelegations(username: string): Promise<VestingDelegation[]> {
    return this.hiveService.getVestingDelegations(username);
  }

  /** Get recent transaction history */
  async getTransactionHistory(
    username: string,
    limit: number = 50,
  ): Promise<AccountHistoryEntry[]> {
    return this.hiveService.getAccountHistory(username, limit);
  }

  /** Format a USD amount */
  formatUsd(amount: number): string {
    return `$${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  /** Format a HIVE/HP amount */
  formatHive(amount: number, symbol: string = 'HIVE'): string {
    return `${amount.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })} ${symbol}`;
  }

  /** Get a human-readable label for a transaction operation */
  getOperationLabel(op: [string, Record<string, unknown>]): string {
    const labels: Record<string, string> = {
      transfer: 'Transfer',
      transfer_to_vesting: 'Power Up',
      withdraw_vesting: 'Power Down',
      delegate_vesting_shares: 'Delegation',
      claim_reward_balance: 'Claim Rewards',
      vote: 'Vote',
      comment: 'Comment',
      custom_json: 'Custom JSON',
      transfer_to_savings: 'Transfer to Savings',
      transfer_from_savings: 'Withdraw from Savings',
      convert: 'Convert HBD',
      collateralized_convert: 'Convert HIVE',
      account_witness_vote: 'Witness Vote',
      update_proposal_votes: 'Proposal Vote',
    };
    return labels[op[0]] ?? op[0];
  }

  /** Get an icon for a transaction operation type */
  getOperationIcon(opType: string): string {
    const icons: Record<string, string> = {
      transfer: 'send',
      transfer_to_vesting: 'bolt',
      withdraw_vesting: 'download',
      delegate_vesting_shares: 'handshake',
      claim_reward_balance: 'redeem',
      vote: 'thumb_up',
      comment: 'chat',
      custom_json: 'data_object',
      transfer_to_savings: 'savings',
      transfer_from_savings: 'savings',
      convert: 'currency_exchange',
      collateralized_convert: 'currency_exchange',
    };
    return icons[opType] ?? 'receipt_long';
  }
}
