import { bindable, resolve } from 'aurelia';
import { IRouter } from '@aurelia/router';
import { IHiveService, IAuthService } from '@hivepress/core';
import { EditorService, type EditorDraft, type ToolbarAction } from '../services/editor-service.js';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

export class HpEditor {
  // ─── Injected Services ─────────────────────────────────────────────────────
  private readonly router = resolve(IRouter);
  private readonly hiveService: IHiveService = resolve(IHiveService);
  private readonly authService: IAuthService = resolve(IAuthService);
  private readonly editorService: EditorService = new EditorService();

  // ─── Route parameters ─────────────────────────────────────────────────────
  @bindable() author: string = '';
  @bindable() permlink: string = '';

  // ─── Editor State ──────────────────────────────────────────────────────────
  draft: EditorDraft = this.editorService.createDraft();
  title: string = '';
  body: string = '';
  preview: string = '';
  tags: string[] = [];
  tagInput: string = '';
  community: string = '';
  featuredImage: string = '';
  rewardType: '50_50' | '100_percent' | 'decline' = '50_50';
  beneficiaries: { account: string; weight: number }[] = [];
  newBeneficiaryAccount: string = '';
  newBeneficiaryWeight: number = 5;

  // ─── UI State ──────────────────────────────────────────────────────────────
  isSubmitting: boolean = false;
  isSaving: boolean = false;
  showPreview: boolean = true;
  showSettings: boolean = true;
  lastSaved: string = '';
  wordCount: number = 0;
  readingTime: number = 0;
  statusMessage: string = '';
  statusType: 'success' | 'error' | '' = '';
  isEditing: boolean = false;

  // ─── Toolbar ───────────────────────────────────────────────────────────────
  toolbarActions: ToolbarAction[] = this.editorService.toolbarActions;
  templates = this.editorService.templates;

  // ─── Communities ───────────────────────────────────────────────────────────
  communities: { name: string; title: string }[] = [];

  // ─── Textarea Reference ────────────────────────────────────────────────────
  textareaRef: HTMLTextAreaElement | null = null;

  async binding(): Promise<void> {
    // Load communities for the community selector
    try {
      const communityList = await this.hiveService.listCommunities('rank', 100);
      this.communities = communityList.map((c) => ({ name: c.name, title: c.title }));
    } catch {
      this.communities = [];
    }

    // If editing an existing post, load it
    if (this.author && this.permlink) {
      this.isEditing = true;
      try {
        const post = await this.hiveService.getPost(this.author, this.permlink);
        this.title = post.title;
        this.body = post.body;
        this.tags = post.json_metadata.tags ?? [];
        this.community = post.community ?? '';
        if (post.json_metadata.image?.[0]) {
          this.featuredImage = post.json_metadata.image[0];
        }
        this.updatePreview();
      } catch {
        this.showStatus('Failed to load post for editing.', 'error');
      }
    } else {
      // Check for saved drafts
      const drafts = this.editorService.getAllDrafts();
      if (drafts.length > 0) {
        const latest = drafts[0];
        this.draft = latest;
        this.title = latest.title;
        this.body = latest.body;
        this.tags = [...latest.tags];
        this.community = latest.community;
        this.featuredImage = latest.featuredImage;
        this.rewardType = latest.rewardType;
        this.beneficiaries = [...latest.beneficiaries];
        this.updatePreview();
      }
    }

    // Start auto-save
    this.syncDraftFromState();
    this.editorService.startAutoSave(this.draft, 30_000);
  }

  detaching(): void {
    this.editorService.stopAutoSave();
  }

  // ─── Body Change Handler ───────────────────────────────────────────────────

  bodyChanged(): void {
    this.updatePreview();
    this.updateStats();
    this.syncDraftFromState();
  }

  titleChanged(): void {
    this.syncDraftFromState();
  }

  private updatePreview(): void {
    try {
      const rawHtml = marked.parse(this.body, { async: false }) as string;
      this.preview = DOMPurify.sanitize(rawHtml);
    } catch {
      this.preview = '<p class="text-error">Preview error</p>';
    }
  }

  private updateStats(): void {
    this.wordCount = this.editorService.countWords(this.body);
    this.readingTime = this.editorService.estimateReadingTime(this.body);
  }

  // ─── Draft Sync ────────────────────────────────────────────────────────────

  private syncDraftFromState(): void {
    this.draft.title = this.title;
    this.draft.body = this.body;
    this.draft.tags = [...this.tags];
    this.draft.community = this.community;
    this.draft.featuredImage = this.featuredImage;
    this.draft.rewardType = this.rewardType;
    this.draft.beneficiaries = [...this.beneficiaries];
  }

  // ─── Toolbar Actions ──────────────────────────────────────────────────────

  applyToolbarAction(action: ToolbarAction): void {
    const textarea = this.textareaRef;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = this.body.substring(start, end);
    const before = this.body.substring(0, start);
    const after = this.body.substring(end);

    if (action.block && start > 0 && before[before.length - 1] !== '\n') {
      // Ensure block-level actions start on a new line
      this.body = before + '\n' + action.before + selectedText + action.after + after;
    } else {
      this.body = before + action.before + (selectedText || 'text') + action.after + after;
    }

    this.updatePreview();
    this.updateStats();

    // Re-focus and position cursor
    requestAnimationFrame(() => {
      textarea.focus();
      const cursorPos = start + action.before.length + (selectedText || 'text').length;
      textarea.setSelectionRange(cursorPos, cursorPos);
    });
  }

  // ─── Tag Management ────────────────────────────────────────────────────────

  addTag(): void {
    const tag = this.tagInput.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (tag && !this.tags.includes(tag) && this.tags.length < 8) {
      this.tags = [...this.tags, tag];
      this.tagInput = '';
      this.syncDraftFromState();
    }
  }

  removeTag(tag: string): void {
    this.tags = this.tags.filter((t) => t !== tag);
    this.syncDraftFromState();
  }

  handleTagKeydown(event: KeyboardEvent): boolean {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      this.addTag();
      return false;
    }
    return true;
  }

  // ─── Beneficiary Management ────────────────────────────────────────────────

  addBeneficiary(): void {
    const account = this.newBeneficiaryAccount.trim().toLowerCase();
    const weight = Math.min(100, Math.max(1, this.newBeneficiaryWeight));

    if (!account) return;
    if (this.beneficiaries.some((b) => b.account === account)) return;

    const totalWeight = this.beneficiaries.reduce((sum, b) => sum + b.weight, 0);
    if (totalWeight + weight > 100) return;

    this.beneficiaries = [
      ...this.beneficiaries,
      { account, weight: weight * 100 }, // Convert percentage to basis points
    ];
    this.newBeneficiaryAccount = '';
    this.newBeneficiaryWeight = 5;
    this.syncDraftFromState();
  }

  removeBeneficiary(account: string): void {
    this.beneficiaries = this.beneficiaries.filter((b) => b.account !== account);
    this.syncDraftFromState();
  }

  get totalBeneficiaryWeight(): number {
    return this.beneficiaries.reduce((sum, b) => sum + b.weight / 100, 0);
  }

  // ─── Template Selection ────────────────────────────────────────────────────

  applyTemplate(templateId: string): void {
    const tmpl = this.templates.find((t) => t.id === templateId);
    if (tmpl) {
      this.body = tmpl.body;
      this.updatePreview();
      this.updateStats();
      this.syncDraftFromState();
    }
  }

  // ─── Save & Submit ─────────────────────────────────────────────────────────

  saveDraft(): void {
    this.isSaving = true;
    this.syncDraftFromState();
    this.editorService.saveDraft(this.draft);
    this.lastSaved = new Date().toLocaleTimeString();
    this.isSaving = false;
    this.showStatus('Draft saved', 'success');
  }

  async submitPost(): Promise<void> {
    if (!this.authService.isLoggedIn || !this.authService.currentUser) {
      this.showStatus('You must be logged in to publish.', 'error');
      return;
    }

    if (!this.title.trim()) {
      this.showStatus('Please enter a title.', 'error');
      return;
    }

    if (!this.body.trim()) {
      this.showStatus('Please enter some content.', 'error');
      return;
    }

    this.isSubmitting = true;
    this.syncDraftFromState();

    try {
      const author = this.authService.currentUser.name;
      const submission = this.editorService.buildPostSubmission(this.draft, author);

      await this.hiveService.broadcastComment({
        parentAuthor: '',
        parentPermlink: submission.category,
        author: submission.author,
        permlink: submission.permlink,
        title: submission.title,
        body: submission.body,
        jsonMetadata: submission.jsonMetadata,
        beneficiaries: submission.beneficiaries,
        maxAcceptedPayout: submission.maxAcceptedPayout,
        percentHBD: submission.percentHBD,
      });

      // Clean up draft after successful publish
      this.editorService.deleteDraft(this.draft.id);
      this.showStatus('Post published successfully!', 'success');

      // Navigate to the published post
      setTimeout(() => {
        this.router.load(`/@${author}/${submission.permlink}`);
      }, 1500);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to publish post.';
      this.showStatus(message, 'error');
    } finally {
      this.isSubmitting = false;
    }
  }

  // ─── UI Toggles ────────────────────────────────────────────────────────────

  togglePreview(): void {
    this.showPreview = !this.showPreview;
  }

  toggleSettings(): void {
    this.showSettings = !this.showSettings;
  }

  // ─── Status Message ────────────────────────────────────────────────────────

  private showStatus(message: string, type: 'success' | 'error'): void {
    this.statusMessage = message;
    this.statusType = type;
    setTimeout(() => {
      this.statusMessage = '';
      this.statusType = '';
    }, 4000);
  }

  // ─── Keyboard Shortcuts ────────────────────────────────────────────────────

  handleKeydown(event: KeyboardEvent): boolean {
    if ((event.ctrlKey || event.metaKey) && event.key === 's') {
      event.preventDefault();
      this.saveDraft();
      return false;
    }

    if ((event.ctrlKey || event.metaKey) && event.key === 'b') {
      event.preventDefault();
      const boldAction = this.toolbarActions.find((a) => a.id === 'bold');
      if (boldAction) this.applyToolbarAction(boldAction);
      return false;
    }

    if ((event.ctrlKey || event.metaKey) && event.key === 'i') {
      event.preventDefault();
      const italicAction = this.toolbarActions.find((a) => a.id === 'italic');
      if (italicAction) this.applyToolbarAction(italicAction);
      return false;
    }

    if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
      event.preventDefault();
      const linkAction = this.toolbarActions.find((a) => a.id === 'link');
      if (linkAction) this.applyToolbarAction(linkAction);
      return false;
    }

    return true;
  }

  // ─── Image URL Helper ──────────────────────────────────────────────────────

  insertImageUrl(): void {
    const url = prompt('Enter image URL:');
    if (url) {
      const imageAction: ToolbarAction = {
        id: 'image-url',
        label: 'Image',
        icon: 'image',
        group: 'insert',
        before: `![image](${url}`,
        after: ')',
      };
      this.applyToolbarAction(imageAction);
    }
  }
}
