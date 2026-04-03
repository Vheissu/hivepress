import { resolve } from 'aurelia';
import { IRouter } from '@aurelia/router';
import { MarkdownService } from '../services/markdown.service';
import { AuthService } from '../services/auth.service';

export class EditorPage {
  private readonly markdownService: MarkdownService = resolve(MarkdownService);
  private readonly authService: AuthService = resolve(AuthService);
  private readonly router: IRouter = resolve(IRouter);

  title: string = '';
  body: string = '';
  preview: string = '';
  summary: string = '';
  selectedCommunity: string = '';
  tags: string[] = [];
  newTag: string = '';
  rewardType: string = '50/50';
  beneficiaries: { account: string; weight: number }[] = [
    { account: 'hivepress', weight: 5 },
  ];
  featuredImage: string = '';
  isDraft: boolean = true;
  showCommunityDropdown: boolean = false;

  communities = [
    { name: 'Hive Archivists', id: 'hive-archivists' },
    { name: 'Photography', id: 'photography' },
    { name: 'StemGeeks', id: 'stemgeeks' },
    { name: 'Design Theory', id: 'design-theory' },
  ];

  get renderedPreview(): string {
    const fullMarkdown = this.title ? `# ${this.title}\n\n${this.body}` : this.body;
    return this.markdownService.render(fullMarkdown);
  }

  get wordCount(): number {
    return this.body.trim().split(/\s+/).filter(w => w.length > 0).length;
  }

  bodyChanged(): void {
    this.preview = this.renderedPreview;
  }

  titleChanged(): void {
    this.preview = this.renderedPreview;
  }

  addTag(): void {
    const tag = this.newTag.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (tag && !this.tags.includes(tag) && this.tags.length < 10) {
      this.tags.push(tag);
      this.newTag = '';
    }
  }

  removeTag(index: number): void {
    this.tags.splice(index, 1);
  }

  selectCommunity(community: { name: string; id: string }): void {
    this.selectedCommunity = community.name;
    this.showCommunityDropdown = false;
  }

  toggleCommunityDropdown(): void {
    this.showCommunityDropdown = !this.showCommunityDropdown;
  }

  insertMarkdown(syntax: string): void {
    switch (syntax) {
      case 'bold':
        this.body += '**bold text**';
        break;
      case 'italic':
        this.body += '*italic text*';
        break;
      case 'h1':
        this.body += '\n# Heading 1\n';
        break;
      case 'h2':
        this.body += '\n## Heading 2\n';
        break;
      case 'link':
        this.body += '[link text](url)';
        break;
      case 'image':
        this.body += '![alt text](image-url)';
        break;
      case 'code':
        this.body += '\n```\ncode here\n```\n';
        break;
      case 'quote':
        this.body += '\n> quote text\n';
        break;
      case 'hr':
        this.body += '\n---\n';
        break;
      case 'table':
        this.body += '\n| Column 1 | Column 2 |\n| :--- | :--- |\n| Cell 1 | Cell 2 |\n';
        break;
    }
    this.bodyChanged();
  }

  async saveDraft(): Promise<void> {
    localStorage.setItem('hp_draft', JSON.stringify({
      title: this.title,
      body: this.body,
      tags: this.tags,
      summary: this.summary,
      community: this.selectedCommunity,
    }));
  }

  async publish(): Promise<void> {
    if (!this.authService.isAuthenticated) {
      this.router.load('/login');
      return;
    }
    // Would broadcast via auth service
  }

  goBack(): void {
    window.history.back();
  }
}

export default EditorPage;
