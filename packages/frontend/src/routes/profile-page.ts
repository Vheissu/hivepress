import { resolve } from 'aurelia';
import { IRouter, IRouteViewModel, Params, RouteNode } from '@aurelia/router';
import { HiveService, type HiveAccount, type HivePost, type AccountProfile } from '../services/hive.service';

export class ProfilePage implements IRouteViewModel {
  private readonly hiveService: HiveService = resolve(HiveService);
  private readonly router: IRouter = resolve(IRouter);

  username: string = '';
  account: HiveAccount | null = null;
  profile: AccountProfile = {};
  posts: HivePost[] = [];
  followerCount: number = 0;
  followingCount: number = 0;
  isLoading: boolean = true;
  activeTab: string = 'posts';

  get avatarUrl(): string {
    return this.profile.profile_image || `https://images.hive.blog/u/${this.username}/avatar`;
  }

  get coverUrl(): string {
    return this.profile.cover_image || '';
  }

  get reputation(): string {
    if (!this.account?.reputation) return '25';
    return this.hiveService.formatReputation(this.account.reputation).toString();
  }

  get joinDate(): string {
    if (!this.account?.created) return '';
    const date = new Date(this.account.created + 'Z');
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }

  async loading(params: Params, next: RouteNode): Promise<void> {
    this.username = params.username as string;
    await this.loadProfile();
  }

  async loadProfile(): Promise<void> {
    this.isLoading = true;
    try {
      this.account = await this.hiveService.getAccount(this.username);
      if (this.account) {
        this.profile = this.hiveService.parseAccountProfile(this.account);
        const followData = await this.hiveService.getFollowCount(this.username);
        this.followerCount = followData.follower_count;
        this.followingCount = followData.following_count;
        this.posts = await this.hiveService.getAccountPosts(this.username, 20);
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
    } finally {
      this.isLoading = false;
    }
  }

  switchTab(tab: string): void {
    this.activeTab = tab;
  }

  navigateToPost(post: HivePost): void {
    this.router.load(`/@${post.author}/${post.permlink}`);
  }
}

export default ProfilePage;
