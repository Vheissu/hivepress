import { bindable, resolve } from 'aurelia';
import { IHiveService } from '@hivepress/core';
import type { Community } from '@hivepress/core';

export class HpCommunitySelector {
  private readonly hiveService: IHiveService = resolve(IHiveService);

  @bindable() value: string = '';
  @bindable() placeholder: string = 'Select a community...';

  communities: Community[] = [];
  filteredCommunities: Community[] = [];
  searchQuery: string = '';
  isOpen: boolean = false;
  isLoading: boolean = false;
  selectedCommunity: Community | null = null;

  async binding(): Promise<void> {
    this.isLoading = true;
    try {
      this.communities = await this.hiveService.listCommunities('rank', 100);
      this.filteredCommunities = [...this.communities];
      // If value is pre-set, find the matching community
      if (this.value) {
        this.selectedCommunity = this.communities.find((c) => c.name === this.value) ?? null;
      }
    } catch {
      this.communities = [];
      this.filteredCommunities = [];
    } finally {
      this.isLoading = false;
    }
  }

  toggleDropdown(): void {
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.searchQuery = '';
      this.filteredCommunities = [...this.communities];
    }
  }

  closeDropdown(): void {
    // Small delay to allow click events to process
    setTimeout(() => {
      this.isOpen = false;
    }, 150);
  }

  filterCommunities(): void {
    const query = this.searchQuery.toLowerCase().trim();
    if (!query) {
      this.filteredCommunities = [...this.communities];
      return;
    }
    this.filteredCommunities = this.communities.filter(
      (c) =>
        c.title.toLowerCase().includes(query) ||
        c.name.toLowerCase().includes(query),
    );
  }

  selectCommunity(community: Community): void {
    this.selectedCommunity = community;
    this.value = community.name;
    this.isOpen = false;
    this.searchQuery = '';

    // Dispatch a custom change event
    const event = new CustomEvent('community-changed', {
      detail: { community },
      bubbles: true,
    });
    document.dispatchEvent(event);
  }

  clearSelection(): void {
    this.selectedCommunity = null;
    this.value = '';
    this.searchQuery = '';
    this.filteredCommunities = [...this.communities];
  }

  formatSubscribers(count: number): string {
    if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
    if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
    return count.toString();
  }
}
