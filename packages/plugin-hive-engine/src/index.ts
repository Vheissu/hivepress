import type { IContainer } from 'aurelia';
import type {
  IHivePressPlugin,
  IPluginManifest,
  IPluginContext,
  IPluginSettingsDefinition,
} from '@hivepress/core';
import { HiveEngineService } from './services/hive-engine-service.js';
import { HpHiveEngineWallet } from './components/hp-hive-engine-wallet.js';
import { HpHiveEngineBalanceCard } from './components/hp-hive-engine-balance-card.js';

/**
 * Hive Engine Plugin
 *
 * Adds support for Hive Engine sidechain tokens,
 * including token wallet views and balance cards.
 */
export class HiveEnginePlugin implements IHivePressPlugin {
  readonly manifest: IPluginManifest = {
    id: 'hivepress-hive-engine',
    name: 'Hive Engine',
    version: '0.1.0',
    author: 'HivePress',
    description:
      'Hive Engine sidechain token support with token wallet, balance cards, and transfer functionality.',
    minCoreVersion: '0.1.0',
    dependencies: ['hivepress-wallet'],
    categories: ['wallet', 'tokens'],
  };

  register(_container: IContainer): void {}

  activate(context: IPluginContext): void {
    // Register hive engine wallet route
    context.routes.add({
      path: 'wallet/tokens',
      component: HpHiveEngineWallet,
      title: 'Hive Engine Tokens',
    });

    context.components.override('hp-hive-engine-wallet', HpHiveEngineWallet);
    context.components.override('hp-hive-engine-balance-card', HpHiveEngineBalanceCard);
  }

  deactivate(context: IPluginContext): void {
    context.routes.remove('wallet/tokens');
  }

  getSettings(): IPluginSettingsDefinition {
    return {
      sections: [
        {
          id: 'hive-engine-settings',
          label: 'Hive Engine',
          fields: [
            {
              id: 'api-url',
              label: 'Hive Engine API URL',
              type: 'text',
              defaultValue: 'https://api.hive-engine.com/rpc',
              description: 'The Hive Engine sidechain API endpoint.',
            },
            {
              id: 'history-api-url',
              label: 'History API URL',
              type: 'text',
              defaultValue: 'https://history.hive-engine.com',
              description: 'The Hive Engine history API endpoint.',
            },
          ],
        },
      ],
    };
  }
}

export default HiveEnginePlugin;
