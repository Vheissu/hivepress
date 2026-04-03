import type { IContainer } from 'aurelia';
import type {
  IHivePressPlugin,
  IPluginManifest,
  IPluginContext,
} from '@hivepress/core';
import { HpCommunityCard } from './components/hp-community-card.js';
import { HpCommunityHeader } from './components/hp-community-header.js';
import { HpCommunityRules } from './components/hp-community-rules.js';

/**
 * Communities Plugin
 *
 * Adds community directory, community pages with headers,
 * rules display, and subscription management.
 */
export class CommunitiesPlugin implements IHivePressPlugin {
  readonly manifest: IPluginManifest = {
    id: 'hivepress-communities',
    name: 'Communities',
    version: '0.1.0',
    author: 'HivePress',
    description:
      'Community directory, community pages, rules display, and subscription management.',
    minCoreVersion: '0.1.0',
    categories: ['social', 'communities'],
  };

  register(_container: IContainer): void {
    // No additional DI registrations needed
  }

  activate(context: IPluginContext): void {
    // Add communities to the primary navigation
    context.menus.addItem('primary', {
      id: 'communities',
      label: 'Communities',
      icon: 'groups',
      url: '/communities',
      order: 30,
    });

    // Register components
    context.components.override('hp-community-card', HpCommunityCard);
    context.components.override('hp-community-header', HpCommunityHeader);
    context.components.override('hp-community-rules', HpCommunityRules);
  }

  deactivate(context: IPluginContext): void {
    context.menus.removeItem('primary', 'communities');
  }
}

export default CommunitiesPlugin;
