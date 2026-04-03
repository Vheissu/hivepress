import { route } from '@aurelia/router';
import { IRouter } from '@aurelia/router';
import { resolve } from 'aurelia';
import { SiteConfigService } from './services/site-config.service';
import { AuthService } from './services/auth.service';
import { toAbsoluteAppUrl } from './utils/location';

@route({
  routes: [
    { path: 'communities', component: import('./routes/communities-page'), title: 'Communities' },
    { path: 'c/:community', component: import('./routes/community-page'), title: 'Community' },
    { path: 'witnesses', component: import('./routes/witnesses-page'), title: 'Witnesses' },
    { path: 'proposals', component: import('./routes/proposals-page'), title: 'Proposals' },
    { path: 'wallet', component: import('./routes/wallet-page'), title: 'Wallet' },
    { path: 'notifications', component: import('./routes/notifications-page'), title: 'Notifications' },
    { path: 'search', component: import('./routes/search-page'), title: 'Search' },
    { path: 'settings', component: import('./routes/settings-page'), title: 'Settings' },
    { path: 'editor', component: import('./routes/editor-page'), title: 'New Post' },
    { path: 'login', component: import('./routes/login-page'), title: 'Login' },
    { path: 'trending', component: import('./routes/feed-page'), title: 'Trending' },
    { path: 'hot', component: import('./routes/feed-page'), title: 'Hot' },
    { path: 'new', component: import('./routes/feed-page'), title: 'New' },
    { path: '@:username/:permlink', component: import('./routes/post-detail-page'), title: 'Post' },
    { path: '@:username', component: import('./routes/profile-page'), title: 'Profile' },
    { path: ['', 'home'], component: import('./routes/feed-page'), title: 'Home' },
  ],
})
export class App {
  private readonly router = resolve(IRouter);
  private readonly siteConfig = resolve(SiteConfigService);
  private readonly authService = resolve(AuthService);
  private readonly handleLocationChange = () => {
    this.syncNavigationState(window.location.pathname);
  };

  activeNav: string = 'home';
  activeTab: string = 'trending';
  searchQuery: string = '';

  communities = [
    { name: 'Design Theory', icon: 'palette', url: '/c/design-theory' },
    { name: 'Hive Devs', icon: 'code', url: '/c/hive-devs' },
  ];

  async binding(): Promise<void> {
    await this.siteConfig.loadConfig();
    this.syncNavigationState(`${window.location.pathname}${window.location.search}`);
  }

  attached(): void {
    window.addEventListener('popstate', this.handleLocationChange);
  }

  detaching(): void {
    window.removeEventListener('popstate', this.handleLocationChange);
  }

  setActiveNav(nav: string): void {
    this.activeNav = nav;
  }

  setActiveTab(tab: string): void {
    this.activeTab = tab;
    this.navigateTo(this.tabToPath(tab));
  }

  navigateTo(path: string): void {
    this.syncNavigationState(path);
    this.router.load(path);
  }

  createPost(): void {
    this.router.load('/editor');
  }

  handleSearchKeydown(event: KeyboardEvent): boolean {
    if (event.key !== 'Enter') {
      return true;
    }

    event.preventDefault();
    this.submitSearch();
    return false;
  }

  submitSearch(): void {
    const query = this.searchQuery.trim();
    if (!query) {
      return;
    }

    this.navigateTo(`/search?q=${encodeURIComponent(query)}`);
  }

  navigateToAccount(): void {
    if (this.authService.currentUser) {
      this.navigateTo(`/@${this.authService.currentUser.username}`);
      return;
    }

    this.navigateTo('/login');
  }

  get siteName(): string {
    return this.siteConfig.siteName;
  }

  get footerLinks(): { label: string; url: string }[] {
    return this.siteConfig.footerLinks.map((link) => ({
      ...link,
      url: this.resolveFooterLink(link.url),
    }));
  }

  get currentUsername(): string | null {
    return this.authService.currentUser?.username ?? null;
  }

  get accountSecondaryText(): string {
    return this.currentUsername ? `@${this.currentUsername}` : 'Log in';
  }

  resolveFooterLink(url: string): string {
    return toAbsoluteAppUrl(url, window.location.origin);
  }

  private tabToPath(tab: string): string {
    switch (tab) {
      case 'hot':
        return '/hot';
      case 'new':
        return '/new';
      case 'feed':
        return '/';
      case 'trending':
      default:
        return '/trending';
    }
  }

  private syncNavigationState(path: string): void {
    const pathname = path.split('?')[0] || '/';
    const search = path.includes('?')
      ? path.slice(path.indexOf('?'))
      : window.location.search;

    if (pathname === '/' || pathname === '/home' || pathname === '/trending') {
      this.activeNav = 'home';
    } else if (pathname.startsWith('/communities') || pathname.startsWith('/c/')) {
      this.activeNav = 'communities';
    } else if (pathname.startsWith('/wallet')) {
      this.activeNav = 'wallet';
    } else if (pathname.startsWith('/witnesses')) {
      this.activeNav = 'witnesses';
    } else if (pathname.startsWith('/proposals')) {
      this.activeNav = 'proposals';
    }

    if (pathname === '/hot') {
      this.activeTab = 'hot';
    } else if (pathname === '/new') {
      this.activeTab = 'new';
    } else if (pathname === '/feed') {
      this.activeTab = 'feed';
    } else {
      this.activeTab = 'trending';
    }

    if (pathname === '/search') {
      this.searchQuery = new URLSearchParams(search).get('q') || '';
    } else if (window.location.pathname !== '/search') {
      this.searchQuery = '';
    }
  }
}
