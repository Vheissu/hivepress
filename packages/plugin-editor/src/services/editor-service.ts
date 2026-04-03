import type { Beneficiary, PostSubmission, PostMetadata } from '@hivepress/core';

/** Structure for a local draft */
export interface EditorDraft {
  id: string;
  title: string;
  body: string;
  tags: string[];
  community: string;
  featuredImage: string;
  beneficiaries: Beneficiary[];
  rewardType: '50_50' | '100_percent' | 'decline';
  createdAt: string;
  updatedAt: string;
}

/** Toolbar action descriptor */
export interface ToolbarAction {
  id: string;
  label: string;
  icon: string;
  shortcut?: string;
  group: 'formatting' | 'insert' | 'block';
  before: string;
  after: string;
  block?: boolean;
}

const DRAFT_STORAGE_KEY = 'hp_editor_drafts';

/**
 * EditorService manages drafts (with localStorage fallback),
 * post templates, and coordinates post submission to the chain.
 */
export class EditorService {
  private autoSaveTimer: ReturnType<typeof setInterval> | null = null;

  /** Predefined toolbar actions for the markdown editor */
  readonly toolbarActions: ToolbarAction[] = [
    { id: 'bold', label: 'Bold', icon: 'format_bold', shortcut: 'Ctrl+B', group: 'formatting', before: '**', after: '**' },
    { id: 'italic', label: 'Italic', icon: 'format_italic', shortcut: 'Ctrl+I', group: 'formatting', before: '*', after: '*' },
    { id: 'strikethrough', label: 'Strikethrough', icon: 'strikethrough_s', group: 'formatting', before: '~~', after: '~~' },
    { id: 'h1', label: 'Heading 1', icon: 'title', group: 'block', before: '# ', after: '', block: true },
    { id: 'h2', label: 'Heading 2', icon: 'format_h2', group: 'block', before: '## ', after: '', block: true },
    { id: 'h3', label: 'Heading 3', icon: 'format_h3', group: 'block', before: '### ', after: '', block: true },
    { id: 'link', label: 'Link', icon: 'link', shortcut: 'Ctrl+K', group: 'insert', before: '[', after: '](url)' },
    { id: 'image', label: 'Image', icon: 'image', group: 'insert', before: '![alt text](', after: ')' },
    { id: 'code', label: 'Inline Code', icon: 'code', shortcut: 'Ctrl+`', group: 'formatting', before: '`', after: '`' },
    { id: 'codeblock', label: 'Code Block', icon: 'data_object', group: 'insert', before: '```\n', after: '\n```', block: true },
    { id: 'blockquote', label: 'Blockquote', icon: 'format_quote', group: 'block', before: '> ', after: '', block: true },
    { id: 'ul', label: 'Bullet List', icon: 'format_list_bulleted', group: 'block', before: '- ', after: '', block: true },
    { id: 'ol', label: 'Numbered List', icon: 'format_list_numbered', group: 'block', before: '1. ', after: '', block: true },
    { id: 'hr', label: 'Horizontal Rule', icon: 'horizontal_rule', group: 'insert', before: '\n---\n', after: '', block: true },
    { id: 'table', label: 'Table', icon: 'table', group: 'insert', before: '\n| Column 1 | Column 2 | Column 3 |\n| --- | --- | --- |\n| ', after: ' |  |  |\n', block: true },
  ];

  /** Post templates for common post types */
  readonly templates: { id: string; name: string; body: string }[] = [
    {
      id: 'blank',
      name: 'Blank Post',
      body: '',
    },
    {
      id: 'article',
      name: 'Article',
      body: '## Introduction\n\nYour introduction here...\n\n## Main Content\n\nYour main content here...\n\n## Conclusion\n\nYour conclusion here...\n',
    },
    {
      id: 'review',
      name: 'Review',
      body: '## Overview\n\nBrief overview of what you\'re reviewing...\n\n## Pros\n\n- \n- \n\n## Cons\n\n- \n- \n\n## Verdict\n\nYour final verdict...\n\n**Rating: /10**\n',
    },
    {
      id: 'tutorial',
      name: 'Tutorial',
      body: '## What You\'ll Learn\n\n- \n- \n\n## Prerequisites\n\n- \n\n## Step 1\n\n...\n\n## Step 2\n\n...\n\n## Summary\n\nWhat was accomplished...\n',
    },
  ];

  // ─── Draft Management ──────────────────────────────────────────────────────

  /** Create a new empty draft */
  createDraft(): EditorDraft {
    const now = new Date().toISOString();
    const draft: EditorDraft = {
      id: this.generateDraftId(),
      title: '',
      body: '',
      tags: [],
      community: '',
      featuredImage: '',
      beneficiaries: [],
      rewardType: '50_50',
      createdAt: now,
      updatedAt: now,
    };
    return draft;
  }

  /** Save a draft to localStorage */
  saveDraft(draft: EditorDraft): void {
    draft.updatedAt = new Date().toISOString();
    const drafts = this.getAllDrafts();
    const existingIndex = drafts.findIndex((d) => d.id === draft.id);
    if (existingIndex >= 0) {
      drafts[existingIndex] = draft;
    } else {
      drafts.push(draft);
    }
    this.persistDrafts(drafts);
  }

  /** Load a draft by ID */
  loadDraft(draftId: string): EditorDraft | null {
    const drafts = this.getAllDrafts();
    return drafts.find((d) => d.id === draftId) ?? null;
  }

  /** Delete a draft by ID */
  deleteDraft(draftId: string): void {
    const drafts = this.getAllDrafts().filter((d) => d.id !== draftId);
    this.persistDrafts(drafts);
  }

  /** Get all drafts sorted by updatedAt descending */
  getAllDrafts(): EditorDraft[] {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return [];
      const drafts: EditorDraft[] = JSON.parse(raw);
      return drafts.sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );
    } catch {
      return [];
    }
  }

  /** Start auto-saving the given draft at the specified interval */
  startAutoSave(draft: EditorDraft, intervalMs: number = 30_000): void {
    this.stopAutoSave();
    this.autoSaveTimer = setInterval(() => {
      this.saveDraft(draft);
    }, intervalMs);
  }

  /** Stop auto-saving */
  stopAutoSave(): void {
    if (this.autoSaveTimer !== null) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
  }

  // ─── Post Submission Helpers ───────────────────────────────────────────────

  /** Generate a permlink from a title */
  generatePermlink(title: string): string {
    const sanitized = title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    const timestamp = Date.now().toString(36);
    return `${sanitized}-${timestamp}`.substring(0, 255);
  }

  /** Build a PostSubmission from an EditorDraft */
  buildPostSubmission(draft: EditorDraft, author: string): PostSubmission {
    const permlink = this.generatePermlink(draft.title);
    const tags = draft.tags.length > 0 ? draft.tags : ['general'];
    const category = draft.community || tags[0] || 'general';

    const jsonMetadata: PostMetadata = {
      tags,
      app: 'hivepress/0.1.0',
      format: 'markdown',
    };

    if (draft.featuredImage) {
      jsonMetadata.image = [draft.featuredImage];
    }

    // Extract description from body (first 160 chars of plain text)
    const plainText = draft.body
      .replace(/[#*_~`>\[\]()!|-]/g, '')
      .replace(/\n+/g, ' ')
      .trim();
    jsonMetadata.description = plainText.substring(0, 160);

    const submission: PostSubmission = {
      author,
      permlink,
      title: draft.title,
      body: draft.body,
      category,
      tags,
      jsonMetadata,
      community: draft.community || undefined,
    };

    // Beneficiaries
    if (draft.beneficiaries.length > 0) {
      submission.beneficiaries = [...draft.beneficiaries].sort((a, b) =>
        a.account.localeCompare(b.account),
      );
    }

    // Reward type mapping
    switch (draft.rewardType) {
      case '100_percent':
        submission.maxAcceptedPayout = '1000000.000 HBD';
        submission.percentHBD = 0;
        break;
      case 'decline':
        submission.maxAcceptedPayout = '0.000 HBD';
        submission.percentHBD = 10000;
        break;
      case '50_50':
      default:
        submission.maxAcceptedPayout = '1000000.000 HBD';
        submission.percentHBD = 10000;
        break;
    }

    return submission;
  }

  /** Extract image URLs from markdown text */
  extractImages(markdown: string): string[] {
    const imageRegex = /!\[.*?\]\((.*?)\)/g;
    const images: string[] = [];
    let match: RegExpExecArray | null;
    while ((match = imageRegex.exec(markdown)) !== null) {
      if (match[1]) images.push(match[1]);
    }
    return images;
  }

  /** Count words in markdown text */
  countWords(text: string): number {
    const plainText = text
      .replace(/[#*_~`>\[\]()!|-]/g, '')
      .replace(/\n+/g, ' ')
      .trim();
    if (!plainText) return 0;
    return plainText.split(/\s+/).length;
  }

  /** Estimate reading time in minutes */
  estimateReadingTime(text: string): number {
    const words = this.countWords(text);
    return Math.max(1, Math.ceil(words / 200));
  }

  // ─── Private Helpers ───────────────────────────────────────────────────────

  private generateDraftId(): string {
    return `draft_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  }

  private persistDrafts(drafts: EditorDraft[]): void {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(drafts));
    } catch {
      // localStorage may be full or unavailable
      console.warn('[EditorService] Failed to persist drafts to localStorage');
    }
  }
}
