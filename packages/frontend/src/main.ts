import Aurelia from 'aurelia';
import { RouterConfiguration } from '@aurelia/router';
import { App } from './app';
import './styles/app.css';

// Value Converters
import { TimeAgoValueConverter } from './value-converters/time-ago';
import { HiveAmountValueConverter } from './value-converters/hive-amount';
import { ReputationValueConverter } from './value-converters/reputation';
import { TruncateValueConverter } from './value-converters/truncate';

// Services
import { HiveService } from './services/hive.service';
import { AuthService } from './services/auth.service';
import { NotificationService } from './services/notification.service';
import { SiteConfigService } from './services/site-config.service';
import { MarkdownService } from './services/markdown.service';

// Components (globally registered)
import { HpPostCard } from './components/hp-post-card';
import { HpComment } from './components/hp-comment';
import { HpVoteButton } from './components/hp-vote-button';
import { HpUserAvatar } from './components/hp-user-avatar';
import { HpNavbar } from './components/hp-navbar';
import { HpSidebar } from './components/hp-sidebar';
import { HpSearchBar } from './components/hp-search-bar';
import { HpLoginModal } from './components/hp-login-modal';
import { HpMarkdownRenderer } from './components/hp-markdown-renderer';
import { HpSkeleton } from './components/hp-skeleton';
import { HpWidgetZone } from './components/hp-widget-zone';
import { HpTagList } from './components/hp-tag-list';

Aurelia
  .register(
    RouterConfiguration.customize({ useUrlFragmentHash: false, useHref: false }),

    // Services (plain class registration = singleton by default)
    HiveService,
    AuthService,
    NotificationService,
    SiteConfigService,
    MarkdownService,

    // Value converters
    TimeAgoValueConverter,
    HiveAmountValueConverter,
    ReputationValueConverter,
    TruncateValueConverter,

    // Global components
    HpPostCard,
    HpComment,
    HpVoteButton,
    HpUserAvatar,
    HpNavbar,
    HpSidebar,
    HpSearchBar,
    HpLoginModal,
    HpMarkdownRenderer,
    HpSkeleton,
    HpWidgetZone,
    HpTagList,
  )
  .app(App)
  .start();
