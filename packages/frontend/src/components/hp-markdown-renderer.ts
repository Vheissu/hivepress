import { bindable, resolve } from 'aurelia';
import { MarkdownService } from '../services/markdown.service';

export class HpMarkdownRenderer {
  @bindable content: string = '';

  private readonly markdownService: MarkdownService = resolve(MarkdownService);

  renderedHtml: string = '';

  contentChanged(): void {
    this.renderedHtml = this.markdownService.render(this.content);
  }

  bound(): void {
    this.contentChanged();
  }
}
