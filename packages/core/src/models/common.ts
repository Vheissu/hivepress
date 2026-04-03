export interface BroadcastResult {
  id: string;
  block_num: number;
  trx_num: number;
  expired: boolean;
}

export interface DynamicGlobalProperties {
  id: number;
  head_block_number: number;
  head_block_id: string;
  time: string;
  current_witness: string;
  total_pow: number;
  num_pow_witnesses: number;
  virtual_supply: string;
  current_supply: string;
  init_hbd_supply: string;
  current_hbd_supply: string;
  total_vesting_fund_hive: string;
  total_vesting_shares: string;
  total_reward_fund_hive: string;
  total_reward_shares2: string;
  pending_rewarded_vesting_shares: string;
  pending_rewarded_vesting_hive: string;
  hbd_interest_rate: number;
  hbd_print_rate: number;
  maximum_block_size: number;
  required_actions_partition_percent: number;
  current_aslot: number;
  recent_slots_filled: string;
  participation_count: number;
  last_irreversible_block_num: number;
  vote_power_reserve_rate: number;
  delegation_return_period: number;
  reverse_auction_seconds: number;
  available_account_subsidies: number;
  hbd_stop_percent: number;
  hbd_start_percent: number;
  next_maintenance_time: string;
  last_budget_time: string;
  next_daily_maintenance_time: string;
  content_reward_percent: number;
  vesting_reward_percent: number;
  proposal_fund_percent: number;
  dhf_interval_ledger: string;
  downvote_pool_percent: number;
}

export interface MedianPrice {
  base: string;
  quote: string;
}

export interface VestingDelegation {
  id: number;
  delegator: string;
  delegatee: string;
  vesting_shares: string;
  min_delegation_time: string;
}

export interface AccountHistoryEntry {
  id: number;
  trx_id: string;
  block: number;
  trx_in_block: number;
  op_in_trx: number;
  virtual_op: boolean;
  timestamp: string;
  op: [string, Record<string, unknown>];
}

export interface OpenOrder {
  id: number;
  created: string;
  expiration: string;
  seller: string;
  orderid: number;
  for_sale: number;
  sell_price: { base: string; quote: string };
  real_price: string;
  rewarded: boolean;
}

export interface SavingsWithdrawal {
  id: number;
  from: string;
  to: string;
  memo: string;
  request_id: number;
  amount: string;
  complete: string;
}

export interface ConversionRequest {
  id: number;
  owner: string;
  requestid: number;
  amount: string;
  conversion_date: string;
}

export interface CollateralizedConversionRequest {
  id: number;
  owner: string;
  requestid: number;
  collateral_amount: string;
  converted_amount: string;
  conversion_date: string;
}

export interface RewardFund {
  id: number;
  name: string;
  reward_balance: string;
  recent_claims: string;
  last_update: string;
  content_constant: string;
  percent_curation_rewards: number;
  percent_content_rewards: number;
  author_reward_curve: string;
  curation_reward_curve: string;
}

export interface FeedHistory {
  id: number;
  current_median_history: MedianPrice;
  market_median_history: MedianPrice;
  current_min_history: MedianPrice;
  current_max_history: MedianPrice;
  price_history: MedianPrice[];
}

export interface ChainProperties {
  account_creation_fee: string;
  maximum_block_size: number;
  hbd_interest_rate: number;
  account_subsidy_budget: number;
  account_subsidy_decay: number;
}

export interface Block {
  block_id: string;
  previous: string;
  timestamp: string;
  witness: string;
  transaction_merkle_root: string;
  extensions: unknown[];
  witness_signature: string;
  transactions: BlockTransaction[];
  signing_key: string;
}

export interface BlockTransaction {
  ref_block_num: number;
  ref_block_prefix: number;
  expiration: string;
  operations: [string, Record<string, unknown>][];
  extensions: unknown[];
  signatures: string[];
  transaction_id: string;
  block_num: number;
  transaction_num: number;
}

export interface BlockHeader {
  previous: string;
  timestamp: string;
  witness: string;
  transaction_merkle_root: string;
  extensions: unknown[];
}

export interface HiveVersion {
  blockchain_version: string;
  hive_revision: string;
  fc_revision: string;
  chain_id: string;
}

export interface SortOption {
  id: string;
  label: string;
  icon?: string;
  apiMethod: string;
}

export interface ProfileTab {
  id: string;
  label: string;
  component: any;
  order: number;
  icon?: string;
}

export interface ToolbarItem {
  id: string;
  label: string;
  icon: string;
  action: () => void;
  order: number;
  group?: string;
}

export interface WalletAction {
  id: string;
  label: string;
  icon?: string;
  action: () => void;
  order: number;
  requiresAuth?: boolean;
}

export interface BalanceCard {
  id: string;
  component: any;
  order: number;
}

export interface AdminNavItem {
  id: string;
  label: string;
  icon?: string;
  route: string;
  order: number;
  badge?: string | number;
  children?: AdminNavItem[];
}

export interface SearchResultType {
  id: string;
  label: string;
  icon?: string;
  component: any;
  search: (query: string, limit?: number) => Promise<unknown[]>;
}
