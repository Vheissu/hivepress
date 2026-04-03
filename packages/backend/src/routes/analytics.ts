import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { randomUUID, createHash } from 'crypto';
import { getDb } from '../database/db.js';
import { requireAdmin } from '../middleware/auth.js';
import { config } from '../config.js';

const trackViewSchema = z.object({
  path: z.string().min(1).max(2048),
  referrer: z.string().max(2048).optional(),
});

export const analyticsRoutes: FastifyPluginAsync = async (app) => {
  // Track a page view (public, rate-limited)
  app.post('/track', async (request, reply) => {
    if (!config.analyticsEnabled) {
      return { success: true, tracked: false };
    }

    let body: z.infer<typeof trackViewSchema>;
    try {
      body = trackViewSchema.parse(request.body);
    } catch (err) {
      return reply.status(400).send({ error: 'Invalid request body' });
    }

    const db = getDb();
    const id = randomUUID();
    const now = new Date().toISOString();

    // Hash the IP for privacy
    const ip = request.ip || 'unknown';
    const ipHash = createHash('sha256').update(ip).digest('hex').substring(0, 16);

    // Try to get username from JWT if present (don't require auth)
    let username: string | null = null;
    try {
      await request.jwtVerify();
      username = request.user.username;
    } catch {
      // Not authenticated, that's fine
    }

    const userAgent = request.headers['user-agent'] || null;

    db.prepare(`
      INSERT INTO analytics_views (id, path, username, ip_hash, referrer, user_agent, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, body.path, username, ipHash, body.referrer || null, userAgent, now);

    return { success: true, tracked: true };
  });

  // Site analytics overview (admin only)
  app.get('/overview', { preHandler: [requireAdmin] }, async (request, reply) => {
    const db = getDb();
    const query = request.query as { days?: string };
    const days = parseInt(query.days || '30');

    const since = new Date();
    since.setDate(since.getDate() - days);
    const sinceStr = since.toISOString();

    // Total views in period
    const totalViews = db
      .prepare('SELECT COUNT(*) as count FROM analytics_views WHERE created_at >= ?')
      .get(sinceStr) as { count: number };

    // Unique visitors (by ip_hash) in period
    const uniqueVisitors = db
      .prepare('SELECT COUNT(DISTINCT ip_hash) as count FROM analytics_views WHERE created_at >= ?')
      .get(sinceStr) as { count: number };

    // Views per day
    const viewsPerDay = db
      .prepare(
        `SELECT DATE(created_at) as date, COUNT(*) as views
         FROM analytics_views
         WHERE created_at >= ?
         GROUP BY DATE(created_at)
         ORDER BY date ASC`
      )
      .all(sinceStr) as { date: string; views: number }[];

    // Top pages
    const topPages = db
      .prepare(
        `SELECT path, COUNT(*) as views, COUNT(DISTINCT ip_hash) as unique_views
         FROM analytics_views
         WHERE created_at >= ?
         GROUP BY path
         ORDER BY views DESC
         LIMIT 20`
      )
      .all(sinceStr) as { path: string; views: number; unique_views: number }[];

    // Top referrers
    const topReferrers = db
      .prepare(
        `SELECT referrer, COUNT(*) as count
         FROM analytics_views
         WHERE created_at >= ? AND referrer IS NOT NULL AND referrer != ''
         GROUP BY referrer
         ORDER BY count DESC
         LIMIT 20`
      )
      .all(sinceStr) as { referrer: string; count: number }[];

    // Authenticated vs anonymous
    const authenticatedViews = db
      .prepare(
        `SELECT COUNT(*) as count FROM analytics_views
         WHERE created_at >= ? AND username IS NOT NULL`
      )
      .get(sinceStr) as { count: number };

    return {
      period: { days, since: sinceStr },
      totalViews: totalViews.count,
      uniqueVisitors: uniqueVisitors.count,
      authenticatedViews: authenticatedViews.count,
      anonymousViews: totalViews.count - authenticatedViews.count,
      viewsPerDay,
      topPages,
      topReferrers,
    };
  });

  // Analytics for a specific post/path (admin only)
  app.get<{ Params: { author: string; permlink: string } }>(
    '/post/:author/:permlink',
    { preHandler: [requireAdmin] },
    async (request, reply) => {
      const db = getDb();
      const path = `/@${request.params.author}/${request.params.permlink}`;
      const query = request.query as { days?: string };
      const days = parseInt(query.days || '30');

      const since = new Date();
      since.setDate(since.getDate() - days);
      const sinceStr = since.toISOString();

      const totalViews = db
        .prepare('SELECT COUNT(*) as count FROM analytics_views WHERE path = ? AND created_at >= ?')
        .get(path, sinceStr) as { count: number };

      const uniqueVisitors = db
        .prepare('SELECT COUNT(DISTINCT ip_hash) as count FROM analytics_views WHERE path = ? AND created_at >= ?')
        .get(path, sinceStr) as { count: number };

      const viewsPerDay = db
        .prepare(
          `SELECT DATE(created_at) as date, COUNT(*) as views
           FROM analytics_views
           WHERE path = ? AND created_at >= ?
           GROUP BY DATE(created_at)
           ORDER BY date ASC`
        )
        .all(path, sinceStr) as { date: string; views: number }[];

      const topReferrers = db
        .prepare(
          `SELECT referrer, COUNT(*) as count
           FROM analytics_views
           WHERE path = ? AND created_at >= ? AND referrer IS NOT NULL AND referrer != ''
           GROUP BY referrer
           ORDER BY count DESC
           LIMIT 10`
        )
        .all(path, sinceStr) as { referrer: string; count: number }[];

      return {
        path,
        period: { days, since: sinceStr },
        totalViews: totalViews.count,
        uniqueVisitors: uniqueVisitors.count,
        viewsPerDay,
        topReferrers,
      };
    }
  );
};
