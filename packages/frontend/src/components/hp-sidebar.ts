import { bindable, resolve } from 'aurelia';
import { IRouter } from '@aurelia/router';

export class HpSidebar {
  @bindable activeItem: string = 'home';

  private readonly router: IRouter = resolve(IRouter);

  navItems = [
    { id: 'home', label: 'Home', icon: 'home', path: '/' },
    { id: 'explore', label: 'Explore', icon: 'explore', path: '/trending' },
    { id: 'communities', label: 'Communities', icon: 'groups', path: '/communities' },
    { id: 'wallet', label: 'Wallet', icon: 'account_balance_wallet', path: '/wallet' },
    { id: 'witnesses', label: 'Witnesses', icon: 'verified_user', path: '/witnesses' },
    { id: 'proposals', label: 'Proposals', icon: 'description', path: '/proposals' },
  ];

  navigateTo(path: string): void {
    this.router.load(path);
  }
}
