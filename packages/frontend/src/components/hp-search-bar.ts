import { bindable, resolve } from 'aurelia';
import { IRouter } from '@aurelia/router';

export class HpSearchBar {
  @bindable placeholder: string = 'Search records...';
  @bindable value: string = '';

  private readonly router: IRouter = resolve(IRouter);

  suggestions: string[] = [];
  showSuggestions: boolean = false;

  onInput(): void {
    if (this.value.length >= 2) {
      this.suggestions = [
        `${this.value} in posts`,
        `${this.value} in communities`,
        `@${this.value}`,
      ];
      this.showSuggestions = true;
    } else {
      this.showSuggestions = false;
    }
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && this.value.trim()) {
      this.search();
    }
    if (event.key === 'Escape') {
      this.showSuggestions = false;
    }
  }

  search(): void {
    this.showSuggestions = false;
    this.router.load(`/search?q=${encodeURIComponent(this.value)}`);
  }

  selectSuggestion(suggestion: string): void {
    this.value = suggestion;
    this.showSuggestions = false;
    this.search();
  }

  onBlur(): void {
    setTimeout(() => {
      this.showSuggestions = false;
    }, 200);
  }
}
