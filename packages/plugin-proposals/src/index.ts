import type { IContainer } from 'aurelia';
import type {
  IHivePressPlugin,
  IPluginManifest,
  IPluginContext,
} from '@hivepress/core';
import { HpProposalCard } from './components/hp-proposal-card.js';

/**
 * Proposals Plugin
 *
 * Displays DHF (Decentralized Hive Fund) proposals with
 * title, creator, daily pay, votes, status, and vote controls.
 */
export class ProposalsPlugin implements IHivePressPlugin {
  readonly manifest: IPluginManifest = {
    id: 'hivepress-proposals',
    name: 'Proposals',
    version: '0.1.0',
    author: 'HivePress',
    description:
      'DHF proposal listing with title, creator, daily pay, vote counts, status badges, and vote controls.',
    minCoreVersion: '0.1.0',
    categories: ['governance'],
  };

  register(_container: IContainer): void {}

  activate(context: IPluginContext): void {
    // Add proposals to primary navigation
    context.menus.addItem('primary', {
      id: 'proposals',
      label: 'Proposals',
      icon: 'description',
      url: '/proposals',
      order: 60,
    });

    context.components.override('hp-proposal-card', HpProposalCard);
  }

  deactivate(context: IPluginContext): void {
    context.menus.removeItem('primary', 'proposals');
  }
}

export default ProposalsPlugin;
