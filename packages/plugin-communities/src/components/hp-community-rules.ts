import { bindable } from 'aurelia';
import type { Community } from '@hivepress/core';

interface CommunityRule {
  number: number;
  title: string;
  description: string;
}

export class HpCommunityRules {
  @bindable() community!: Community;
  @bindable() collapsed: boolean = true;

  get rules(): CommunityRule[] {
    // Parse rules from community description or flag_text
    // Communities store rules in the description field or flag_text
    const text = this.community?.flag_text || this.community?.description || '';
    if (!text.trim()) {
      return this.defaultRules;
    }

    // Try to parse numbered rules from text
    const lines = text.split('\n').filter((l) => l.trim());
    const rules: CommunityRule[] = [];
    let ruleNumber = 1;

    for (const line of lines) {
      const trimmed = line.trim();
      // Match patterns like "1. Rule text" or "- Rule text"
      const numbered = trimmed.match(/^\d+\.\s*(.+)/);
      const bulleted = trimmed.match(/^[-*]\s*(.+)/);
      const content = numbered?.[1] ?? bulleted?.[1] ?? trimmed;

      if (content) {
        // Check if there's a title:description pattern
        const colonSplit = content.split(':');
        if (colonSplit.length >= 2 && colonSplit[0].length < 60) {
          rules.push({
            number: ruleNumber,
            title: colonSplit[0].trim(),
            description: colonSplit.slice(1).join(':').trim(),
          });
        } else {
          rules.push({
            number: ruleNumber,
            title: content,
            description: '',
          });
        }
        ruleNumber++;
      }
    }

    return rules.length > 0 ? rules : this.defaultRules;
  }

  private get defaultRules(): CommunityRule[] {
    return [
      {
        number: 1,
        title: 'Be respectful',
        description: 'Treat all community members with respect.',
      },
      {
        number: 2,
        title: 'Stay on topic',
        description: 'Posts should be relevant to the community theme.',
      },
      {
        number: 3,
        title: 'No spam',
        description: 'Avoid repetitive or low-quality content.',
      },
    ];
  }

  toggleCollapse(): void {
    this.collapsed = !this.collapsed;
  }
}
