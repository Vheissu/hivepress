import { resolve } from 'aurelia';
import { IRouteViewModel, Params, RouteNode } from '@aurelia/router';
import { HiveService, type HivePost } from '../services/hive.service';

export class FeedPage implements IRouteViewModel {
  private readonly hiveService: HiveService = resolve(HiveService);

  posts: HivePost[] = [];
  isLoading: boolean = true;
  activeSort: string = 'trending';
  trendingTags: string[] = ['cryptography', 'typography', 'web3', 'governance', 'minimalism', 'archiving'];

  topCommunities = [
    { name: 'Hive News Network', subscribers: '12.4k', avatar: '' },
    { name: 'Code Archivists', subscribers: '8.1k', avatar: '' },
    { name: 'Visual Journals', subscribers: '24.5k', avatar: '' },
  ];

  networkStats = {
    lastBlock: '#82,912,402',
    activeWitnesses: '19 / 20',
    hivePrice: '$0.342',
  };

  async loading(params: Params, next: RouteNode): Promise<void> {
    await this.loadPosts();
  }

  async loadPosts(): Promise<void> {
    this.isLoading = true;
    try {
      switch (this.activeSort) {
        case 'hot':
          this.posts = await this.hiveService.getHotPosts('', 20);
          break;
        case 'new':
          this.posts = await this.hiveService.getNewPosts('', 20);
          break;
        case 'trending':
        default:
          this.posts = await this.hiveService.getTrendingPosts('', 20);
          break;
      }
    } catch (error) {
      console.error('Failed to load posts:', error);
      this.posts = [];
    } finally {
      this.isLoading = false;
    }
  }

  async switchSort(sort: string): Promise<void> {
    if (this.activeSort === sort) return;
    this.activeSort = sort;
    await this.loadPosts();
  }
}

export default FeedPage;
