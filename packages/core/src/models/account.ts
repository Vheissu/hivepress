export interface HiveAccount {
  id: number;
  name: string;
  posting_json_metadata: string;
  json_metadata: string;
  reputation: number;
  balance: string;
  savings_balance: string;
  hbd_balance: string;
  savings_hbd_balance: string;
  vesting_shares: string;
  delegated_vesting_shares: string;
  received_vesting_shares: string;
  vesting_withdraw_rate: string;
  next_vesting_withdrawal: string;
  to_withdraw: number;
  withdrawn: number;
  post_count: number;
  created: string;
  last_vote_time: string;
  voting_manabar: { current_mana: number; last_update_time: number };
  downvote_manabar: { current_mana: number; last_update_time: number };
  reward_hive_balance: string;
  reward_hbd_balance: string;
  reward_vesting_balance: string;
  witness_votes: string[];
  proxy: string;
  recovery_account: string;
  posting: Authority;
  active: Authority;
  owner: Authority;
  memo_key: string;
}

export interface Authority {
  weight_threshold: number;
  account_auths: [string, number][];
  key_auths: [string, number][];
}

export interface Follow {
  follower: string;
  following: string;
  what: string[];
}
