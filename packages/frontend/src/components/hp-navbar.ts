import { bindable, resolve } from 'aurelia';
import { IRouter } from '@aurelia/router';

export class HpNavbar {
  @bindable title: string = 'HivePress';
  @bindable showSearch: boolean = true;
  @bindable showBack: boolean = false;

  private readonly router: IRouter = resolve(IRouter);

  searchQuery: string = '';

  goBack(): void {
    window.history.back();
  }

  search(): void {
    if (this.searchQuery.trim()) {
      this.router.load(`/search?q=${encodeURIComponent(this.searchQuery)}`);
    }
  }

  navigateTo(path: string): void {
    this.router.load(path);
  }
}
