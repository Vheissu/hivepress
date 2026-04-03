import { DI } from 'aurelia';
import type { Post } from '../models/post.js';
import type { HiveAccount, Follow } from '../models/account.js';
import type { Community, CommunitySubscription } from '../models/community.js';
import type { Witness } from '../models/witness.js';
import type { Proposal, ProposalVote } from '../models/proposal.js';
import type { HiveNotification } from '../models/notification.js';
import type {
  BroadcastResult,
  DynamicGlobalProperties,
  MedianPrice,
  VestingDelegation,
  AccountHistoryEntry,
  OpenOrder,
  SavingsWithdrawal,
  ConversionRequest,
  CollateralizedConversionRequest,
  RewardFund,
  FeedHistory,
  ChainProperties,
  Block,
  BlockHeader,
  HiveVersion,
} from '../models/common.js';
import type { IWidgetInstance } from './widget.js';
import type { IMenuItem } from './menu-registry.js';

// ─── IHiveService ──────────────────────────────────────────────────────────────

export const IHiveService = DI.createInterface<IHiveService>('IHiveService');

export interface IHiveService {
  // Configuration
  setNodes(nodes: string[]): void;
  getActiveNode(): string;

  // Feeds
  getTrendingPosts(tag?: string, limit?: number, startAuthor?: string, startPermlink?: string): Promise<Post[]>;
  getHotPosts(tag?: string, limit?: number): Promise<Post[]>;
  getNewPosts(tag?: string, limit?: number): Promise<Post[]>;
  getPromotedPosts(limit?: number): Promise<Post[]>;
  getFeedForUser(username: string, limit?: number): Promise<Post[]>;

  // Posts
  getPost(author: string, permlink: string): Promise<Post>;
  getPostReplies(author: string, permlink: string): Promise<Post[]>;
  getPostsByAuthor(author: string, limit?: number): Promise<Post[]>;

  // Accounts
  getAccount(username: string): Promise<HiveAccount>;
  getAccounts(usernames: string[]): Promise<HiveAccount[]>;
  getFollowers(username: string, limit?: number): Promise<Follow[]>;
  getFollowing(username: string, limit?: number): Promise<Follow[]>;
  getFollowCount(username: string): Promise<{ followers: number; following: number }>;

  // Wallet
  getDynamicGlobalProperties(): Promise<DynamicGlobalProperties>;
  getCurrentMedianHistoryPrice(): Promise<MedianPrice>;
  getVestingDelegations(account: string): Promise<VestingDelegation[]>;
  getAccountHistory(username: string, limit?: number, filter?: number[]): Promise<AccountHistoryEntry[]>;
  getOpenOrders(username: string): Promise<OpenOrder[]>;
  getSavingsWithdrawals(username: string): Promise<SavingsWithdrawal[]>;
  getConversionRequests(username: string): Promise<ConversionRequest[]>;
  getCollateralizedConversionRequests(username: string): Promise<CollateralizedConversionRequest[]>;

  // Communities
  listCommunities(sort?: string, limit?: number): Promise<Community[]>;
  getCommunity(name: string): Promise<Community>;
  getCommunityPosts(name: string, sort?: string, limit?: number): Promise<Post[]>;
  getSubscribedCommunities(username: string): Promise<CommunitySubscription[]>;

  // Witnesses
  getWitnesses(limit?: number): Promise<Witness[]>;
  getWitnessesByVote(from?: string, limit?: number): Promise<Witness[]>;
  getWitnessVotes(username: string): Promise<string[]>;

  // Proposals (DHF)
  listProposals(status?: string, order?: string, limit?: number): Promise<Proposal[]>;
  getProposalVotes(proposalId: number): Promise<ProposalVote[]>;

  // Blockchain
  getBlock(blockNum: number): Promise<Block>;
  getBlockHeader(blockNum: number): Promise<BlockHeader>;
  getChainProperties(): Promise<ChainProperties>;
  getRewardFund(name: string): Promise<RewardFund>;
  getFeedHistory(): Promise<FeedHistory>;
  getVersion(): Promise<HiveVersion>;

  // Broadcast (requires auth)
  broadcastComment(params: CommentParams): Promise<BroadcastResult>;
  broadcastVote(voter: string, author: string, permlink: string, weight: number): Promise<BroadcastResult>;
  broadcastTransfer(from: string, to: string, amount: string, memo: string): Promise<BroadcastResult>;
  broadcastCustomJson(id: string, json: string, requiredAuths: string[], requiredPostingAuths: string[]): Promise<BroadcastResult>;
  broadcastDelegateVestingShares(delegator: string, delegatee: string, vestingShares: string): Promise<BroadcastResult>;
  broadcastTransferToSavings(from: string, to: string, amount: string, memo: string): Promise<BroadcastResult>;
  broadcastWithdrawFromSavings(from: string, requestId: number, to: string, amount: string, memo: string): Promise<BroadcastResult>;
  broadcastConvert(owner: string, amount: string): Promise<BroadcastResult>;
  broadcastCollateralizedConvert(owner: string, amount: string): Promise<BroadcastResult>;
  broadcastWitnessVote(account: string, witness: string, approve: boolean): Promise<BroadcastResult>;
  broadcastProposalVote(voter: string, proposalIds: number[], approve: boolean): Promise<BroadcastResult>;
  broadcastReblog(account: string, author: string, permlink: string): Promise<BroadcastResult>;
  broadcastFollow(follower: string, following: string): Promise<BroadcastResult>;
  broadcastMute(follower: string, following: string): Promise<BroadcastResult>;
  broadcastClaimRewards(account: string, rewardHive: string, rewardHBD: string, rewardVests: string): Promise<BroadcastResult>;
}

/** Parameters for broadcasting a comment or post */
export interface CommentParams {
  parentAuthor: string;
  parentPermlink: string;
  author: string;
  permlink: string;
  title: string;
  body: string;
  jsonMetadata: Record<string, unknown>;
  beneficiaries?: { account: string; weight: number }[];
  maxAcceptedPayout?: string;
  percentHBD?: number;
}

// ─── IAuthService ──────────────────────────────────────────────────────────────

export const IAuthService = DI.createInterface<IAuthService>('IAuthService');

export type KeyRole = 'posting' | 'active' | 'owner' | 'memo';

export interface IAuthService {
  /** Currently logged-in user, or null */
  readonly currentUser: HiveAccount | null;
  /** Whether a user is currently logged in */
  readonly isLoggedIn: boolean;
  /** The active auth provider (keychain, hivesigner, hiveauth) */
  readonly activeProvider: IAuthProvider | null;

  /** Register an auth provider (plugins can add new ones) */
  registerProvider(provider: IAuthProvider): void;
  /** Get all registered auth providers */
  getProviders(): IAuthProvider[];

  /** Login with the given provider */
  login(providerId: string, username: string): Promise<LoginResult>;
  /** Logout */
  logout(): void;

  /** Sign a transaction using the active provider */
  signTransaction(tx: Transaction, keys: KeyRole[]): Promise<SignedTransaction>;
  /** Request a signature for arbitrary data */
  signBuffer(data: string, keyRole: KeyRole): Promise<string>;
}

export interface IAuthProvider {
  /** Unique provider identifier */
  id: string;
  /** Human-readable name */
  name: string;
  /** Icon identifier or URL */
  icon: string;
  /** Whether this provider is available (e.g. Keychain checks for browser extension) */
  isAvailable(): Promise<boolean>;
  /** Authenticate the user */
  authenticate(username: string): Promise<AuthResult>;
  /** Sign a Hive transaction */
  signTransaction(tx: Transaction, keys: KeyRole[]): Promise<SignedTransaction>;
  /** Sign arbitrary data */
  signBuffer(data: string, keyRole: KeyRole): Promise<string>;
}

/** Result of a login attempt */
export interface LoginResult {
  success: boolean;
  account?: HiveAccount;
  error?: string;
}

/** Result of an authentication attempt */
export interface AuthResult {
  success: boolean;
  username?: string;
  error?: string;
}

/** Placeholder for a Hive transaction object */
export interface Transaction {
  ref_block_num: number;
  ref_block_prefix: number;
  expiration: string;
  operations: unknown[];
  extensions: unknown[];
}

/** Placeholder for a signed Hive transaction */
export interface SignedTransaction extends Transaction {
  signatures: string[];
}

// ─── INotificationService ──────────────────────────────────────────────────────

export const INotificationService = DI.createInterface<INotificationService>('INotificationService');

export interface INotificationService {
  /** Unread notification count (observable) */
  readonly unreadCount: number;

  /** Get notifications for the current user */
  getNotifications(limit?: number, lastId?: string): Promise<HiveNotification[]>;
  /** Mark a notification as read */
  markRead(notificationId: string): Promise<void>;
  /** Mark all as read */
  markAllRead(): Promise<void>;
  /** Start polling for new notifications */
  startPolling(intervalMs?: number): void;
  /** Stop polling */
  stopPolling(): void;
}

// ─── ISiteConfig ───────────────────────────────────────────────────────────────

export const ISiteConfig = DI.createInterface<ISiteConfig>('ISiteConfig');

/** Widget placement configuration */
export interface IWidgetPlacement {
  id: string;
  widgetId: string;
  zone: string;
  order: number;
  config: Record<string, unknown>;
}

export interface ISiteConfig {
  // Site info
  siteName: string;
  siteTagline: string;
  siteDescription: string;
  siteLogo: string;
  siteFavicon: string;
  defaultLanguage: string;

  // Theme
  activeThemeId: string;
  themeCustomizations: Record<string, unknown>;

  // Plugins
  enabledPluginIds: string[];
  pluginConfigs: Record<string, Record<string, unknown>>;

  // Widgets
  widgetPlacements: IWidgetPlacement[];

  // Menus
  menus: Record<string, IMenuItem[]>;

  // Blockchain
  rpcNodes: string[];
  defaultRpcNode: string;

  // Content
  defaultFeedSort: 'trending' | 'hot' | 'new' | 'promoted';
  nsfwPolicy: 'show' | 'blur' | 'hide';
  defaultRewardType: '50_50' | '100_percent' | 'decline';

  // Monetization
  siteBeneficiaryAccount: string;
  siteBeneficiaryPercent: number;

  // Methods
  get<T>(key: string): T;
  set(key: string, value: unknown): Promise<void>;
  save(): Promise<void>;
  load(): Promise<void>;
}
