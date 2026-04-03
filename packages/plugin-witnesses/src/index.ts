import type { IContainer } from 'aurelia';
import type {
  IHivePressPlugin,
  IPluginManifest,
  IPluginContext,
} from '@hivepress/core';
import { HpWitnessTable } from './components/hp-witness-table.js';

/**
 * Witnesses Plugin
 *
 * Displays the Hive witness ranking table with vote buttons,
 * rank, name, votes, last block, version, and price feed.
 */
export class WitnessesPlugin implements IHivePressPlugin {
  readonly manifest: IPluginManifest = {
    id: 'hivepress-witnesses',
    name: 'Witnesses',
    version: '0.1.0',
    author: 'HivePress',
    description:
      'Witness ranking table with vote buttons, rank, name, votes, last block, version, and price feed.',
    minCoreVersion: '0.1.0',
    categories: ['governance'],
  };

  register(_container: IContainer): void {}

  activate(context: IPluginContext): void {
    // Register witness route
    context.routes.add({
      path: 'witnesses',
      component: HpWitnessTable,
      title: 'Witnesses',
    });

    // Add to primary navigation
    context.menus.addItem('primary', {
      id: 'witnesses',
      label: 'Witnesses',
      icon: 'verified_user',
      url: '/witnesses',
      order: 50,
    });

    context.components.override('hp-witness-table', HpWitnessTable);
  }

  deactivate(context: IPluginContext): void {
    context.routes.remove('witnesses');
    context.menus.removeItem('primary', 'witnesses');
  }
}

export default WitnessesPlugin;
