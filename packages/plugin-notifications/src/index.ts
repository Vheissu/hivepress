import type { IContainer } from 'aurelia';
import type {
  IHivePressPlugin,
  IPluginManifest,
  IPluginContext,
  IPluginSettingsDefinition,
} from '@hivepress/core';
import { HpNotificationBell } from './components/hp-notification-bell.js';
import { HpNotificationList } from './components/hp-notification-list.js';

/**
 * Notifications Plugin
 *
 * Provides a notification bell with unread count badge
 * and a full notification list view.
 */
export class NotificationsPlugin implements IHivePressPlugin {
  readonly manifest: IPluginManifest = {
    id: 'hivepress-notifications',
    name: 'Notifications',
    version: '0.1.0',
    author: 'HivePress',
    description:
      'Notification bell with unread count badge and notification list with mark-read functionality.',
    minCoreVersion: '0.1.0',
    categories: ['social'],
  };

  register(_container: IContainer): void {}

  activate(context: IPluginContext): void {
    // Register notifications route
    context.routes.add({
      path: 'notifications',
      component: HpNotificationList,
      title: 'Notifications',
    });

    // Register the bell component for header widgets
    context.widgets.register({
      id: 'notification-bell',
      name: 'Notification Bell',
      component: HpNotificationBell,
      allowedZones: ['header'],
      defaultConfig: {},
      configSchema: { fields: [] },
    });

    context.components.override('hp-notification-bell', HpNotificationBell);
    context.components.override('hp-notification-list', HpNotificationList);
  }

  deactivate(context: IPluginContext): void {
    context.routes.remove('notifications');
    context.widgets.unregister('notification-bell');
  }

  getSettings(): IPluginSettingsDefinition {
    return {
      sections: [
        {
          id: 'notification-settings',
          label: 'Notification Settings',
          fields: [
            {
              id: 'poll-interval',
              label: 'Poll Interval (seconds)',
              type: 'number',
              defaultValue: 60,
              description: 'How frequently to check for new notifications.',
            },
            {
              id: 'notification-types',
              label: 'Enabled Notification Types',
              type: 'text',
              defaultValue: 'reply,mention,vote,reblog,follow,transfer',
              description: 'Comma-separated list of notification types to display.',
            },
          ],
        },
      ],
    };
  }
}

export default NotificationsPlugin;
