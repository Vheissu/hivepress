import { resolve } from 'aurelia';
import { IRouter, IRouteViewModel, Params, RouteNode } from '@aurelia/router';

export interface SearchResult {
  author: string;
  permlink: string;
  title: string;
  snippet: string;
  tags: string[];
  community?: string;
  created_at: string;
}

export function getSearchQueryFromLocation(
  search: string,
  fallback: string = '',
): string {
  const params = new URLSearchParams(search);
  return (params.get('q') || fallback).trim();
}

export class SearchPage implements IRouteViewModel {
  private readonly router: IRouter = resolve(IRouter);

  query: string = '';
  activeTab: string = 'posts';
  isLoading: boolean = false;
  results: SearchResult[] = [];
  resultCount: number = 0;
  errorMessage: string = '';

  trendingTags = [
    { name: '#DecentralizedID', count: '1.2k entries this week' },
    { name: '#PrivacyProtocol', count: '843 entries this week' },
    { name: '#VerifiableCredentials', count: '620 entries this week' },
    { name: '#ZKProof', count: '512 entries this week' },
  ];

  async loading(params: Params, next: RouteNode): Promise<void> {
    const fallback = typeof params.q === 'string' ? params.q : '';
    this.query = getSearchQueryFromLocation(window.location.search, fallback);
    if (this.query) {
      await this.search();
    }
  }

  async search(): Promise<void> {
    if (!this.query.trim()) return;
    this.isLoading = true;
    this.errorMessage = '';

    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(this.query)}&limit=20`);
      if (!response.ok) {
        throw new Error('Search request failed');
      }

      const payload = await response.json();
      this.results = Array.isArray(payload.results) ? payload.results : [];
      this.resultCount =
        typeof payload.total === 'number' ? payload.total : this.results.length;
    } catch (error) {
      this.errorMessage =
        error instanceof Error ? error.message : 'Search failed.';
      this.results = [];
      this.resultCount = 0;
    } finally {
      this.isLoading = false;
    }
  }

  switchTab(tab: string): void {
    this.activeTab = tab;
  }

  navigateToPost(post: SearchResult): void {
    this.router.load(`/@${post.author}/${post.permlink}`);
  }
}

export default SearchPage;
