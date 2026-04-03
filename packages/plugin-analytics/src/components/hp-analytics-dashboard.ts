import { AnalyticsService, type AnalyticsSummary } from '../services/analytics-service.js';

export class HpAnalyticsDashboard {
  private analyticsService: AnalyticsService = new AnalyticsService();

  summary: AnalyticsSummary | null = null;
  isLoading: boolean = true;
  error: string = '';
  dateRange: '7d' | '30d' | '90d' = '30d';

  get startDate(): string {
    const now = new Date();
    const days = this.dateRange === '7d' ? 7 : this.dateRange === '30d' ? 30 : 90;
    const start = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    return start.toISOString().split('T')[0];
  }

  get endDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  get formattedBounceRate(): string {
    return `${((this.summary?.bounceRate ?? 0) * 100).toFixed(1)}%`;
  }

  get formattedAvgDuration(): string {
    const seconds = this.summary?.avgSessionDuration ?? 0;
    if (seconds < 60) return `${Math.round(seconds)}s`;
    const minutes = Math.floor(seconds / 60);
    const remaining = Math.round(seconds % 60);
    return `${minutes}m ${remaining}s`;
  }

  async binding(): Promise<void> {
    this.analyticsService.init();
    await this.loadSummary();
  }

  async loadSummary(): Promise<void> {
    this.isLoading = true;
    this.error = '';

    try {
      this.summary = await this.analyticsService.getSummary(this.startDate, this.endDate);
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Failed to load analytics.';
    } finally {
      this.isLoading = false;
    }
  }

  async setDateRange(range: '7d' | '30d' | '90d'): Promise<void> {
    this.dateRange = range;
    await this.loadSummary();
  }

  formatNumber(num: number): string {
    if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
    if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
    return num.toLocaleString();
  }

  getBarHeight(value: number, maxValue: number): string {
    if (maxValue === 0) return '0%';
    return `${Math.max(4, (value / maxValue) * 100)}%`;
  }

  getMaxPageViews(): number {
    if (!this.summary?.pageViewsByDay) return 0;
    return Math.max(...this.summary.pageViewsByDay.map((d) => d.views), 1);
  }
}
