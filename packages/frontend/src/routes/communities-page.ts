import { resolve } from 'aurelia';
import { IRouter, IRouteViewModel, Params, RouteNode } from '@aurelia/router';
import { HiveService } from '../services/hive.service';

export class CommunitiesPage implements IRouteViewModel {
  private readonly hiveService: HiveService = resolve(HiveService);
  private readonly router: IRouter = resolve(IRouter);

  communities: any[] = [];
  isLoading: boolean = true;
  searchQuery: string = '';

  get filteredCommunities(): any[] {
    if (!this.searchQuery) return this.communities;
    const q = this.searchQuery.toLowerCase();
    return this.communities.filter((c: any) =>
      c.title?.toLowerCase().includes(q) || c.name?.toLowerCase().includes(q)
    );
  }

  async loading(params: Params, next: RouteNode): Promise<void> {
    this.isLoading = true;
    try {
      this.communities = await this.hiveService.getListCommunities(100);
    } catch (error) {
      console.error('Failed to load communities:', error);
      this.communities = [];
    } finally {
      this.isLoading = false;
    }
  }

  navigateToCommunity(name: string): void {
    this.router.load(`/c/${name}`);
  }

  formatSubscribers(count: number): string {
    if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
    return count.toString();
  }
}

export default CommunitiesPage;
