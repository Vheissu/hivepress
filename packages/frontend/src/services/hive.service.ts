type DhiveClient = import('@hiveio/dhive').Client;

const HIVE_NODES = [
  'https://api.hive.blog',
  'https://api.deathwing.me',
  'https://anyx.io',
  'https://api.openhive.network',
];

export interface HivePost {
  author: string;
  permlink: string;
  title: string;
  body: string;
  json_metadata: string;
  category: string;
  created: string;
  last_update: string;
  active_votes: { voter: string; weight: number; rshares: string; percent: number; time: string }[];
  children: number;
  net_votes: number;
  pending_payout_value: string;
  total_payout_value: string;
  curator_payout_value: string;
  author_reputation: string;
  url: string;
  root_title: string;
  beneficiaries: { account: string; weight: number }[];
  max_accepted_payout: string;
  reblogged_by: string[];
  community?: string;
  community_title?: string;
}

export interface HiveAccount {
  name: string;
  balance: string;
  savings_balance: string;
  hbd_balance: string;
  savings_hbd_balance: string;
  vesting_shares: string;
  delegated_vesting_shares: string;
  received_vesting_shares: string;
  posting_json_metadata: string;
  json_metadata: string;
  reputation: string;
  post_count: number;
  created: string;
  active: string;
  last_vote_time: string;
  voting_manabar: { current_mana: string; last_update_time: number };
}

export interface AccountProfile {
  name?: string;
  about?: string;
  location?: string;
  website?: string;
  profile_image?: string;
  cover_image?: string;
}

export class HiveService {
  private client: DhiveClient | null = null;
  private clientFactoryPromise: Promise<typeof import('@hiveio/dhive').Client> | null = null;
  private nodeIndex: number = 0;

  private async getClientFactory(): Promise<typeof import('@hiveio/dhive').Client> {
    if (!this.clientFactoryPromise) {
      this.clientFactoryPromise = import('@hiveio/dhive').then((module) => module.Client);
    }

    return this.clientFactoryPromise;
  }

  private async getClient(): Promise<DhiveClient> {
    if (!this.client) {
      const Client = await this.getClientFactory();
      this.client = new Client(HIVE_NODES[this.nodeIndex]);
    }

    return this.client;
  }

  private async failover(): Promise<void> {
    this.nodeIndex = (this.nodeIndex + 1) % HIVE_NODES.length;
    const Client = await this.getClientFactory();
    this.client = new Client(HIVE_NODES[this.nodeIndex]);
  }

  private async withRetry<T>(fn: (client: DhiveClient) => Promise<T>, retries = 3): Promise<T> {
    for (let i = 0; i < retries; i++) {
      const client = await this.getClient();

      try {
        return await fn(client);
      } catch (error) {
        if (i < retries - 1) {
          await this.failover();
        } else {
          throw error;
        }
      }
    }
    throw new Error('All retries exhausted');
  }

  async getTrendingPosts(tag: string = '', limit: number = 20): Promise<HivePost[]> {
    return this.withRetry(async (client) => {
      const result = await client.database.getDiscussions('trending', {
        tag,
        limit,
      });
      return result as unknown as HivePost[];
    });
  }

  async getHotPosts(tag: string = '', limit: number = 20): Promise<HivePost[]> {
    return this.withRetry(async (client) => {
      const result = await client.database.getDiscussions('hot', {
        tag,
        limit,
      });
      return result as unknown as HivePost[];
    });
  }

  async getNewPosts(tag: string = '', limit: number = 20): Promise<HivePost[]> {
    return this.withRetry(async (client) => {
      const result = await client.database.getDiscussions('created', {
        tag,
        limit,
      });
      return result as unknown as HivePost[];
    });
  }

  async getFeedPosts(username: string, limit: number = 20): Promise<HivePost[]> {
    return this.withRetry(async (client) => {
      const result = await client.database.getDiscussions('feed', {
        tag: username,
        limit,
      });
      return result as unknown as HivePost[];
    });
  }

  async getPost(author: string, permlink: string): Promise<HivePost | null> {
    return this.withRetry(async (client) => {
      const result = await client.database.call('get_content', [author, permlink]);
      if (result && result.author) {
        return result as unknown as HivePost;
      }
      return null;
    });
  }

  async getPostReplies(author: string, permlink: string): Promise<HivePost[]> {
    return this.withRetry(async (client) => {
      const result = await client.database.call('get_content_replies', [author, permlink]);
      return result as unknown as HivePost[];
    });
  }

  async getAccount(username: string): Promise<HiveAccount | null> {
    return this.withRetry(async (client) => {
      const accounts = await client.database.getAccounts([username]);
      if (accounts.length > 0) {
        return accounts[0] as unknown as HiveAccount;
      }
      return null;
    });
  }

  async getAccountPosts(username: string, limit: number = 20): Promise<HivePost[]> {
    return this.withRetry(async (client) => {
      const result = await client.database.getDiscussions('blog', {
        tag: username,
        limit,
      });
      return result as unknown as HivePost[];
    });
  }

  async getFollowCount(username: string): Promise<{ follower_count: number; following_count: number }> {
    return this.withRetry(async (client) => {
      const result = await client.database.call('get_follow_count', [username]);
      return result;
    });
  }

  async getCommunity(name: string): Promise<any> {
    return this.withRetry(async (client) => {
      const result = await client.call('bridge', 'get_community', { name, observer: '' });
      return result;
    });
  }

  async getCommunityPosts(community: string, sort: string = 'trending', limit: number = 20): Promise<HivePost[]> {
    return this.withRetry(async (client) => {
      const result = await client.call('bridge', 'get_ranked_posts', {
        sort,
        tag: community,
        limit,
        observer: '',
      });
      return result as unknown as HivePost[];
    });
  }

  async getListCommunities(limit: number = 100): Promise<any[]> {
    return this.withRetry(async (client) => {
      const result = await client.call('bridge', 'list_communities', {
        limit,
        sort: 'rank',
      });
      return result;
    });
  }

  async getWitnesses(limit: number = 100): Promise<any[]> {
    return this.withRetry(async (client) => {
      const result = await client.database.call('get_witnesses_by_vote', ['', limit]);
      return result;
    });
  }

  async getDynamicGlobalProperties(): Promise<any> {
    return this.withRetry(async (client) => {
      return await client.database.getDynamicGlobalProperties();
    });
  }

  async getAccountHistory(username: string, start: number = -1, limit: number = 20): Promise<any[]> {
    return this.withRetry(async (client) => {
      return await client.database.getAccountHistory(username, start, limit);
    });
  }

  parseAccountProfile(account: HiveAccount): AccountProfile {
    try {
      const metadata = account.posting_json_metadata || account.json_metadata;
      if (metadata) {
        const parsed = JSON.parse(metadata);
        return parsed.profile || {};
      }
    } catch {
      // ignore parse errors
    }
    return {};
  }

  parsePayoutAmount(payoutStr: string): number {
    if (!payoutStr) return 0;
    const parts = payoutStr.split(' ');
    return parseFloat(parts[0]) || 0;
  }

  formatReputation(rep: string | number): number {
    const reputation = typeof rep === 'string' ? parseInt(rep, 10) : rep;
    if (reputation === 0) return 25;
    const neg = reputation < 0;
    const absRep = Math.abs(reputation);
    let log = Math.log10(absRep);
    if (isNaN(log)) log = 0;
    log = Math.max(log - 9, 0);
    if (log < 0) log = 0;
    const out = (neg ? -1 : 1) * log * 9 + 25;
    return Math.round(out * 10) / 10;
  }

  vestingToHP(vestingShares: string, totalVesting: string, totalVestingFund: string): number {
    const vesting = parseFloat(vestingShares.replace(' VESTS', ''));
    const totalV = parseFloat(totalVesting.replace(' VESTS', ''));
    const totalVF = parseFloat(totalVestingFund.replace(' HIVE', ''));
    return (vesting / totalV) * totalVF;
  }
}
