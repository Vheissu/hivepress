/** An analytics event to be tracked */
export interface AnalyticsEvent {
  type: 'pageview' | 'engagement' | 'action';
  path: string;
  timestamp: number;
  sessionId: string;
  referrer: string;
  userAgent: string;
  screenWidth: number;
  screenHeight: number;
  metadata?: Record<string, unknown>;
}

/** Aggregated analytics data for the dashboard */
export interface AnalyticsSummary {
  totalPageViews: number;
  uniqueVisitors: number;
  avgSessionDuration: number;
  bounceRate: number;
  topPages: { path: string; views: number }[];
  pageViewsByDay: { date: string; views: number }[];
  referrers: { source: string; count: number }[];
  deviceBreakdown: { device: string; count: number }[];
}

const STORAGE_KEY = 'hp_analytics_queue';
const SESSION_KEY = 'hp_analytics_session';

/**
 * AnalyticsService tracks page views and user engagement,
 * batches events, and sends them to the backend API.
 * Falls back to localStorage when the backend is unavailable.
 */
export class AnalyticsService {
  private eventQueue: AnalyticsEvent[] = [];
  private flushTimer: ReturnType<typeof setInterval> | null = null;
  private sessionId: string = '';
  private endpoint: string = '/api/analytics';
  private batchSize: number = 10;
  private flushIntervalMs: number = 30_000;
  private isEnabled: boolean = true;

  /** Initialize the analytics service */
  init(options?: {
    endpoint?: string;
    batchSize?: number;
    flushIntervalMs?: number;
    enabled?: boolean;
  }): void {
    this.endpoint = options?.endpoint ?? this.endpoint;
    this.batchSize = options?.batchSize ?? this.batchSize;
    this.flushIntervalMs = options?.flushIntervalMs ?? this.flushIntervalMs;
    this.isEnabled = options?.enabled ?? this.isEnabled;

    // Generate or restore session ID
    this.sessionId = this.getOrCreateSessionId();

    // Load any queued events from localStorage
    this.loadQueue();

    // Start the flush interval
    this.startFlushTimer();
  }

  /** Track a page view */
  trackPageView(path: string, metadata?: Record<string, unknown>): void {
    if (!this.isEnabled) return;

    const event: AnalyticsEvent = {
      type: 'pageview',
      path,
      timestamp: Date.now(),
      sessionId: this.sessionId,
      referrer: document.referrer,
      userAgent: navigator.userAgent,
      screenWidth: window.screen.width,
      screenHeight: window.screen.height,
      metadata,
    };

    this.eventQueue.push(event);
    this.persistQueue();

    // Auto-flush if batch size reached
    if (this.eventQueue.length >= this.batchSize) {
      this.flush();
    }
  }

  /** Track a custom engagement event */
  trackEngagement(action: string, path: string, metadata?: Record<string, unknown>): void {
    if (!this.isEnabled) return;

    const event: AnalyticsEvent = {
      type: 'engagement',
      path,
      timestamp: Date.now(),
      sessionId: this.sessionId,
      referrer: document.referrer,
      userAgent: navigator.userAgent,
      screenWidth: window.screen.width,
      screenHeight: window.screen.height,
      metadata: { action, ...metadata },
    };

    this.eventQueue.push(event);
    this.persistQueue();
  }

  /** Send all queued events to the backend */
  async flush(): Promise<void> {
    if (this.eventQueue.length === 0) return;

    const events = [...this.eventQueue];
    this.eventQueue = [];
    this.persistQueue();

    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events }),
      });

      if (!response.ok) {
        // Re-queue events on failure
        this.eventQueue.unshift(...events);
        this.persistQueue();
      }
    } catch {
      // Network error: re-queue events
      this.eventQueue.unshift(...events);
      this.persistQueue();
    }
  }

  /** Get analytics summary (fetches from backend) */
  async getSummary(
    startDate: string,
    endDate: string,
  ): Promise<AnalyticsSummary> {
    try {
      const response = await fetch(
        `${this.endpoint}/summary?start=${startDate}&end=${endDate}`,
      );
      if (!response.ok) throw new Error('Failed to fetch analytics summary');
      return (await response.json()) as AnalyticsSummary;
    } catch {
      // Return empty summary as fallback
      return this.getLocalSummary();
    }
  }

  /** Stop the flush timer */
  destroy(): void {
    this.stopFlushTimer();
    this.flush();
  }

  // ─── Private Helpers ───────────────────────────────────────────────────────

  private getOrCreateSessionId(): string {
    let sessionId = sessionStorage.getItem(SESSION_KEY);
    if (!sessionId) {
      sessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
      sessionStorage.setItem(SESSION_KEY, sessionId);
    }
    return sessionId;
  }

  private loadQueue(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        this.eventQueue = JSON.parse(raw);
      }
    } catch {
      this.eventQueue = [];
    }
  }

  private persistQueue(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.eventQueue));
    } catch {
      // localStorage may be full
    }
  }

  private startFlushTimer(): void {
    this.stopFlushTimer();
    this.flushTimer = setInterval(() => this.flush(), this.flushIntervalMs);
  }

  private stopFlushTimer(): void {
    if (this.flushTimer !== null) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
  }

  /** Build a local summary from queued events (fallback) */
  private getLocalSummary(): AnalyticsSummary {
    const pageViews = this.eventQueue.filter((e) => e.type === 'pageview');
    const pathCounts: Record<string, number> = {};
    const dayCounts: Record<string, number> = {};
    const sessions = new Set<string>();

    for (const event of pageViews) {
      pathCounts[event.path] = (pathCounts[event.path] ?? 0) + 1;
      sessions.add(event.sessionId);

      const day = new Date(event.timestamp).toISOString().split('T')[0];
      dayCounts[day] = (dayCounts[day] ?? 0) + 1;
    }

    const topPages = Object.entries(pathCounts)
      .map(([path, views]) => ({ path, views }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10);

    const pageViewsByDay = Object.entries(dayCounts)
      .map(([date, views]) => ({ date, views }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      totalPageViews: pageViews.length,
      uniqueVisitors: sessions.size,
      avgSessionDuration: 0,
      bounceRate: 0,
      topPages,
      pageViewsByDay,
      referrers: [],
      deviceBreakdown: [],
    };
  }
}
