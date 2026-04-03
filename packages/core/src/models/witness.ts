export interface Witness {
  id: number;
  owner: string;
  created: string;
  url: string;
  votes: string;
  virtual_last_update: string;
  virtual_position: string;
  virtual_scheduled_time: string;
  total_missed: number;
  last_confirmed_block_num: number;
  signing_key: string;
  props: WitnessProps;
  hbd_exchange_rate: { base: string; quote: string };
  last_hbd_exchange_update: string;
  running_version: string;
  hardfork_version_vote: string;
  hardfork_time_vote: string;
}

export interface WitnessProps {
  account_creation_fee: string;
  maximum_block_size: number;
  hbd_interest_rate: number;
  account_subsidy_budget: number;
  account_subsidy_decay: number;
}
