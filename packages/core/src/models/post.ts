export interface Post {
  id: number;
  author: string;
  permlink: string;
  category: string;
  title: string;
  body: string;
  json_metadata: PostMetadata;
  created: string;
  last_update: string;
  depth: number;
  children: number;
  net_rshares: number;
  active_votes: ActiveVote[];
  pending_payout_value: string;
  curator_payout_value: string;
  total_payout_value: string;
  max_accepted_payout: string;
  percent_hbd: number;
  author_reputation: number;
  beneficiaries: Beneficiary[];
  community?: string;
  community_title?: string;
  stats?: PostStats;
  url: string;
}

export interface PostMetadata {
  tags?: string[];
  image?: string[];
  links?: string[];
  app?: string;
  format?: string;
  description?: string;
  [key: string]: unknown;
}

export interface ActiveVote {
  voter: string;
  weight: number;
  rshares: number;
  percent: number;
  reputation: number;
  time: string;
}

export interface Beneficiary {
  account: string;
  /** Weight in basis points (100 = 1%) */
  weight: number;
}

export interface PostStats {
  total_votes: number;
  is_pinned?: boolean;
  hide?: boolean;
  gray?: boolean;
  flag_weight?: number;
}

export interface CommentSubmission {
  parentAuthor: string;
  parentPermlink: string;
  author: string;
  permlink: string;
  body: string;
  jsonMetadata?: Record<string, unknown>;
}

export interface PostSubmission {
  author: string;
  permlink: string;
  title: string;
  body: string;
  category: string;
  tags: string[];
  jsonMetadata: PostMetadata;
  beneficiaries?: Beneficiary[];
  maxAcceptedPayout?: string;
  percentHBD?: number;
  community?: string;
}
