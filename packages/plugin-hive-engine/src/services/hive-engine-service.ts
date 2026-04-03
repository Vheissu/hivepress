/**
 * Token balance from the Hive Engine sidechain
 */
export interface HiveEngineToken {
  symbol: string;
  name: string;
  balance: string;
  stake: string;
  pendingUnstake: string;
  delegationsIn: string;
  delegationsOut: string;
  precision: number;
  icon: string;
  usdValue?: number;
}

/**
 * Token market data
 */
export interface HiveEngineMarket {
  symbol: string;
  lastPrice: string;
  volume: string;
  priceChangePercent: string;
  highestBid: string;
  lowestAsk: string;
}

/**
 * Token transfer history entry
 */
export interface HiveEngineTransaction {
  txId: string;
  timestamp: number;
  symbol: string;
  from: string;
  to: string;
  quantity: string;
  memo: string;
  type: 'transfer' | 'stake' | 'unstake' | 'delegate' | 'undelegate' | 'issue';
}

/**
 * Token info/metadata
 */
export interface HiveEngineTokenInfo {
  symbol: string;
  name: string;
  issuer: string;
  maxSupply: string;
  circulatingSupply: string;
  precision: number;
  stakingEnabled: boolean;
  delegationEnabled: boolean;
  icon: string;
  url: string;
}

const DEFAULT_API_URL = 'https://api.hive-engine.com/rpc';
const DEFAULT_HISTORY_URL = 'https://history.hive-engine.com';

/**
 * HiveEngineService provides an interface to the Hive Engine sidechain API
 * for querying token balances, market data, and performing token operations.
 */
export class HiveEngineService {
  private apiUrl: string;
  private historyUrl: string;

  constructor(apiUrl?: string, historyUrl?: string) {
    this.apiUrl = apiUrl ?? DEFAULT_API_URL;
    this.historyUrl = historyUrl ?? DEFAULT_HISTORY_URL;
  }

  /** Configure the API endpoints */
  setEndpoints(apiUrl: string, historyUrl: string): void {
    this.apiUrl = apiUrl;
    this.historyUrl = historyUrl;
  }

  /** Get all token balances for an account */
  async getBalances(account: string): Promise<HiveEngineToken[]> {
    const result = await this.callContract('tokens', 'balances', {
      account,
    });

    if (!Array.isArray(result)) return [];

    return result.map((entry: Record<string, unknown>) => ({
      symbol: String(entry.symbol ?? ''),
      name: String(entry.symbol ?? ''),
      balance: String(entry.balance ?? '0'),
      stake: String(entry.stake ?? '0'),
      pendingUnstake: String(entry.pendingUnstake ?? '0'),
      delegationsIn: String(entry.delegationsIn ?? '0'),
      delegationsOut: String(entry.delegationsOut ?? '0'),
      precision: Number(entry.precision ?? 8),
      icon: '',
    }));
  }

  /** Get token market data */
  async getMarketData(symbol: string): Promise<HiveEngineMarket | null> {
    const result = await this.callContract('market', 'metrics', {
      symbol,
    });

    if (!result || !Array.isArray(result) || result.length === 0) return null;
    const data = result[0] as Record<string, unknown>;

    return {
      symbol: String(data.symbol ?? ''),
      lastPrice: String(data.lastPrice ?? '0'),
      volume: String(data.volume ?? '0'),
      priceChangePercent: String(data.priceChangePercent ?? '0'),
      highestBid: String(data.highestBid ?? '0'),
      lowestAsk: String(data.lowestAsk ?? '0'),
    };
  }

  /** Get token info/metadata */
  async getTokenInfo(symbol: string): Promise<HiveEngineTokenInfo | null> {
    const result = await this.callContract('tokens', 'tokens', {
      symbol,
    });

    if (!result || !Array.isArray(result) || result.length === 0) return null;
    const data = result[0] as Record<string, unknown>;

    return {
      symbol: String(data.symbol ?? ''),
      name: String(data.name ?? ''),
      issuer: String(data.issuer ?? ''),
      maxSupply: String(data.maxSupply ?? '0'),
      circulatingSupply: String(data.circulatingSupply ?? '0'),
      precision: Number(data.precision ?? 8),
      stakingEnabled: Boolean(data.stakingEnabled),
      delegationEnabled: Boolean(data.delegationEnabled),
      icon: String(data.icon ?? ''),
      url: String(data.url ?? ''),
    };
  }

  /** Get transfer history for an account */
  async getTransferHistory(
    account: string,
    symbol?: string,
    limit: number = 50,
  ): Promise<HiveEngineTransaction[]> {
    try {
      const params: Record<string, unknown> = { account, limit };
      if (symbol) params.symbol = symbol;

      const response = await fetch(
        `${this.historyUrl}/accountHistory?account=${account}&limit=${limit}${symbol ? `&symbol=${symbol}` : ''}`,
      );
      const data = (await response.json()) as Record<string, unknown>[];

      if (!Array.isArray(data)) return [];

      return data.map((entry) => ({
        txId: String(entry.transactionId ?? ''),
        timestamp: Number(entry.timestamp ?? 0),
        symbol: String(entry.symbol ?? ''),
        from: String(entry.from ?? ''),
        to: String(entry.to ?? ''),
        quantity: String(entry.quantity ?? '0'),
        memo: String(entry.memo ?? ''),
        type: (entry.operation as HiveEngineTransaction['type']) ?? 'transfer',
      }));
    } catch {
      return [];
    }
  }

  /** Format a token amount with proper precision */
  formatAmount(amount: string, precision: number = 8): string {
    const num = parseFloat(amount);
    if (isNaN(num)) return '0';
    return num.toLocaleString(undefined, {
      minimumFractionDigits: Math.min(precision, 3),
      maximumFractionDigits: Math.min(precision, 8),
    });
  }

  /** Calculate USD value of a token balance */
  calculateUsdValue(
    balance: string,
    priceInHive: string,
    hiveUsdPrice: number,
  ): number {
    const balanceNum = parseFloat(balance);
    const priceNum = parseFloat(priceInHive);
    if (isNaN(balanceNum) || isNaN(priceNum)) return 0;
    return balanceNum * priceNum * hiveUsdPrice;
  }

  // ─── Private API Call ──────────────────────────────────────────────────────

  private async callContract(
    contract: string,
    table: string,
    query: Record<string, unknown>,
  ): Promise<unknown> {
    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'find',
          params: {
            contract,
            table,
            query,
            limit: 1000,
            offset: 0,
          },
        }),
      });

      const data = (await response.json()) as { result?: unknown };
      return data.result ?? [];
    } catch (err) {
      console.error(`[HiveEngine] API call failed: ${contract}.${table}`, err);
      return [];
    }
  }
}
