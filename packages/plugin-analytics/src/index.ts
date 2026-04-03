import type { IContainer } from 'aurelia';
import type {
  IHivePressPlugin,
  IPluginManifest,
  IPluginContext,
  IPluginSettingsDefinition,
} from '@hivepress/core';
import { AnalyticsService } from './services/analytics-service.js';
import { HpAnalyticsDashboard } from './components/hp-analytics-dashboard.js';

/**
 * Analytics Plugin
 *
 * Tracks page views, user engagement, and provides
 * an admin analytics dashboard. Requires a backend
 * service to persist analytics data.
 */
export class AnalyticsPlugin implements IHivePressPlugin {
  readonly manifest: IPluginManifest = {
    id: 'hivepress-analytics',
    name: 'Analytics',
    version: '0.1.0',
    author: 'HivePress',
    description:
      'Page view tracking, engagement metrics, and admin analytics dashboard.',
    minCoreVersion: '0.1.0',
    categories: ['admin', 'analytics'],
  };

  private analyticsService: AnalyticsService | null = null;

  register(_container: IContainer): void {}

  activate(context: IPluginContext): void {
    // Initialize analytics service
    this.analyticsService = new AnalyticsService();
    this.analyticsService.init();

    // Register admin dashboard route
    context.routes.add({
      path: 'admin/analytics',
      component: HpAnalyticsDashboard,
      title: 'Analytics Dashboard',
      settings: { requiresAdmin: true },
    });

    // Add to admin settings
    context.settings.addPage({
      id: 'analytics',
      label: 'Analytics',
      icon: 'bar_chart',
      component: HpAnalyticsDashboard,
      order: 20,
    });

    // Track page views on route changes
    context.hooks.addAction('route:changed', (payload: unknown) => {
      const data = payload as { path?: string };
      if (this.analyticsService && data?.path) {
        this.analyticsService.trackPageView(data.path);
      }
    });

    context.components.override('hp-analytics-dashboard', HpAnalyticsDashboard);
  }

  deactivate(context: IPluginContext): void {
    if (this.analyticsService) {
      this.analyticsService.flush();
      this.analyticsService = null;
    }
    context.routes.remove('admin/analytics');
    context.settings.removePage('analytics');
  }

  getSettings(): IPluginSettingsDefinition {
    return {
      sections: [
        {
          id: 'analytics-config',
          label: 'Analytics Configuration',
          fields: [
            {
              id: 'enable-tracking',
              label: 'Enable Page View Tracking',
              type: 'boolean',
              defaultValue: true,
              description: 'Track page views for analytics reporting.',
            },
            {
              id: 'backend-endpoint',
              label: 'Analytics API Endpoint',
              type: 'text',
              defaultValue: '/api/analytics',
              description: 'Backend endpoint for sending analytics data.',
            },
            {
              id: 'batch-size',
              label: 'Batch Size',
              type: 'number',
              defaultValue: 10,
              description: 'Number of events to batch before sending to the backend.',
            },
            {
              id: 'flush-interval',
              label: 'Flush Interval (seconds)',
              type: 'number',
              defaultValue: 30,
              description: 'How often to send batched events.',
            },
          ],
        },
      ],
    };
  }
}

export default AnalyticsPlugin;
