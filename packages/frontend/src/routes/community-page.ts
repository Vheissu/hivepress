import { resolve } from 'aurelia';
import { IRouter, IRouteViewModel, Params, RouteNode } from '@aurelia/router';
import { HiveService, type HivePost } from '../services/hive.service';

export class CommunityPage implements IRouteViewModel {
  private readonly hiveService: HiveService = resolve(HiveService);
  private readonly router: IRouter = resolve(IRouter);

  communityId: string = '';
  community: any = null;
  posts: HivePost[] = [];
  isLoading: boolean = true;
  activeTab: string = 'posts';

  rules = [
    'No ephemeral content. All posts must contribute to the long-term record.',
    'Verify all signatures before claiming artifact authenticity.',
    'Maintain high editorial standards for all narrative entries.',
  ];

  moderators = [
    { name: 'Archivist_Prime', initials: 'AP' },
    { name: 'Curator_X', initials: 'CX' },
  ];

  get communityName(): string {
    return this.community?.title || this.communityId;
  }

  get memberCount(): string {
    const count = this.community?.subscribers || 0;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
    return count.toString();
  }

  get communityDescription(): string {
    return this.community?.about || '';
  }

  async loading(params: Params, next: RouteNode): Promise<void> {
    this.communityId = params.community as string;
    await this.loadCommunity();
  }

  async loadCommunity(): Promise<void> {
    this.isLoading = true;
    try {
      this.community = await this.hiveService.getCommunity(this.communityId);
      this.posts = await this.hiveService.getCommunityPosts(this.communityId, 'trending', 20);
    } catch (error) {
      console.error('Failed to load community:', error);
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

export default CommunityPage;
