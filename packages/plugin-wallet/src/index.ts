import type { IContainer } from 'aurelia';
import type {
  IHivePressPlugin,
  IPluginManifest,
  IPluginContext,
  IPluginSettingsDefinition,
} from '@hivepress/core';
import { HpWalletOverview } from './components/hp-wallet-overview.js';
import { HpTransferModal } from './components/hp-transfer-modal.js';
import { HpPowerModal } from './components/hp-power-modal.js';
import { HpDelegationModal } from './components/hp-delegation-modal.js';

/**
 * Wallet Plugin
 *
 * Full Hive wallet management including balance overview,
 * transfers, power up/down, delegations, and transaction history.
 */
export class WalletPlugin implements IHivePressPlugin {
  readonly manifest: IPluginManifest = {
    id: 'hivepress-wallet',
    name: 'Wallet',
    version: '0.1.0',
    author: 'HivePress',
    description:
      'Full Hive wallet management with balance cards, transfers, power up/down, delegations, and transaction history.',
    minCoreVersion: '0.1.0',
    categories: ['wallet', 'finance'],
  };

  register(_container: IContainer): void {
    // Services are resolved via IHiveService from core
  }

  activate(context: IPluginContext): void {
    // Register wallet route
    context.routes.add({
      path: 'wallet',
      component: HpWalletOverview,
      title: 'Wallet',
    });

    // Register wallet route for viewing other users' wallets
    context.routes.add({
      path: '@:username/wallet',
      component: HpWalletOverview,
      title: 'Wallet',
    });

    // Add wallet to the primary menu
    context.menus.addItem('primary', {
      id: 'wallet',
      label: 'Wallet',
      icon: 'account_balance_wallet',
      url: '/wallet',
      order: 40,
    });

    // Register components
    context.components.override('hp-wallet-overview', HpWalletOverview);
    context.components.override('hp-transfer-modal', HpTransferModal);
    context.components.override('hp-power-modal', HpPowerModal);
    context.components.override('hp-delegation-modal', HpDelegationModal);
  }

  deactivate(context: IPluginContext): void {
    context.routes.remove('wallet');
    context.routes.remove('@:username/wallet');
    context.menus.removeItem('primary', 'wallet');
  }

  getSettings(): IPluginSettingsDefinition {
    return {
      sections: [
        {
          id: 'wallet-display',
          label: 'Wallet Display',
          fields: [
            {
              id: 'show-usd-estimates',
              label: 'Show USD Estimates',
              type: 'boolean',
              defaultValue: true,
              description: 'Display estimated USD values alongside HIVE/HBD balances.',
            },
            {
              id: 'transaction-history-limit',
              label: 'Transaction History Limit',
              type: 'number',
              defaultValue: 50,
              description: 'Number of transactions to display in history.',
            },
          ],
        },
      ],
    };
  }
}

export default WalletPlugin;
