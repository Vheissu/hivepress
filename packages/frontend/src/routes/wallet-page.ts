import { resolve } from 'aurelia';
import { IRouteViewModel, Params, RouteNode } from '@aurelia/router';
import { HiveService, type HiveAccount } from '../services/hive.service';
import { AuthService } from '../services/auth.service';

interface WalletData {
  hive: string;
  hivePower: string;
  hbd: string;
  savings: string;
  estimatedValue: string;
  pendingHP: string;
  pendingHBD: string;
}

interface Delegation {
  user: string;
  direction: 'Incoming' | 'Outgoing';
  amount: string;
  date: string;
}

interface Transaction {
  type: string;
  icon: string;
  iconColor: string;
  description: string;
  time: string;
  amountPrimary: string;
  amountSecondary?: string;
}

export class WalletPage implements IRouteViewModel {
  private readonly hiveService: HiveService = resolve(HiveService);
  private readonly authService: AuthService = resolve(AuthService);

  isLoading: boolean = true;
  username: string = '';

  wallet: WalletData = {
    hive: '0.000',
    hivePower: '0.000',
    hbd: '0.000 HBD',
    savings: '0.000 HBD',
    estimatedValue: '$0.00',
    pendingHP: '0.00 HP',
    pendingHBD: '0.00 HBD',
  };

  delegations: Delegation[] = [
    { user: '@leo.voter', direction: 'Incoming', amount: '5,000.00', date: 'Oct 12, 2023' },
    { user: '@hive-123', direction: 'Outgoing', amount: '250.00', date: 'Jan 04, 2024' },
    { user: '@curie', direction: 'Incoming', amount: '12,400.00', date: 'Dec 28, 2023' },
  ];

  transactions: Transaction[] = [
    {
      type: 'Author Reward',
      icon: 'history_edu',
      iconColor: 'text-primary-container',
      description: 'Payout for "The Future of Blockchain Archiving"',
      time: '2 hours ago',
      amountPrimary: '+18.24 HP',
      amountSecondary: '+4.12 HBD',
    },
    {
      type: 'Transfer Sent',
      icon: 'payments',
      iconColor: 'text-secondary',
      description: 'To @exchange_hub - Memo: deposit-7721',
      time: 'Yesterday',
      amountPrimary: '-150.00 HIVE',
    },
    {
      type: 'Curation Reward',
      icon: 'auto_graph',
      iconColor: 'text-tertiary',
      description: 'Reward for upvoting @creative_mind/the-golden-hour',
      time: 'Jan 14, 2024',
      amountPrimary: '+0.042 HP',
    },
  ];

  actions = [
    { label: 'Send', icon: 'send' },
    { label: 'Power Up', icon: 'trending_up' },
    { label: 'Power Down', icon: 'trending_down' },
    { label: 'Savings', icon: 'savings' },
    { label: 'Delegate', icon: 'group_add' },
    { label: 'Convert', icon: 'currency_exchange' },
  ];

  async loading(params: Params, next: RouteNode): Promise<void> {
    this.isLoading = true;
    this.username = this.authService.currentUser?.username || 'guest';

    try {
      if (this.authService.isAuthenticated && this.authService.currentUser) {
        const account = await this.hiveService.getAccount(this.authService.currentUser.username);
        if (account) {
          const globals = await this.hiveService.getDynamicGlobalProperties();
          const totalVesting = globals.total_vesting_shares;
          const totalVestingFund = globals.total_vesting_fund_hive;

          const hp = this.hiveService.vestingToHP(account.vesting_shares, totalVesting, totalVestingFund);
          const hive = parseFloat(account.balance.split(' ')[0]);
          const hbd = parseFloat(account.hbd_balance.split(' ')[0]);
          const savingsHbd = parseFloat(account.savings_hbd_balance.split(' ')[0]);

          this.wallet = {
            hive: hive.toLocaleString('en-US', { minimumFractionDigits: 3 }),
            hivePower: hp.toLocaleString('en-US', { minimumFractionDigits: 3 }),
            hbd: `${hbd.toFixed(2)} HBD`,
            savings: `${savingsHbd.toFixed(2)} HBD`,
            estimatedValue: `$${((hive + hp) * 0.34 + hbd + savingsHbd).toFixed(2)}`,
            pendingHP: '0.00 HP',
            pendingHBD: '0.00 HBD',
          };
          this.username = this.authService.currentUser.username;
        }
      }
    } catch (error) {
      console.error('Failed to load wallet:', error);
    } finally {
      this.isLoading = false;
    }
  }
}

export default WalletPage;
