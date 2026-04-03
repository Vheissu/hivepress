import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { getDb } from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';

const markReadSchema = z.object({
  ids: z.array(z.string()).optional(),
  all: z.boolean().optional(),
});

export const notificationRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', requireAuth);

  // Get notifications for the current user
  app.get('/', async (request, reply) => {
    const user = request.user;
    const db = getDb();

    const query = request.query as { limit?: string; offset?: string; unread?: string };
    const limit = Math.min(parseInt(query.limit || '50'), 100);
    const offset = parseInt(query.offset || '0');
    const unreadOnly = query.unread === 'true';

    let sql = 'SELECT * FROM notifications WHERE username = ?';
    const params: any[] = [user.username];

    if (unreadOnly) {
      sql += ' AND read = 0';
    }

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const notifications = db.prepare(sql).all(...params) as any[];

    // Get unread count
    const unreadCount = db
      .prepare('SELECT COUNT(*) as count FROM notifications WHERE username = ? AND read = 0')
      .get(user.username) as { count: number };

    return {
      notifications,
      unreadCount: unreadCount.count,
      limit,
      offset,
    };
  });

  // Mark notifications as read
  app.post('/read', async (request, reply) => {
    const user = request.user;
    let body: z.infer<typeof markReadSchema>;
    try {
      body = markReadSchema.parse(request.body);
    } catch (err) {
      return reply.status(400).send({ error: 'Invalid request body' });
    }

    const db = getDb();

    if (body.all) {
      // Mark all as read
      const result = db
        .prepare('UPDATE notifications SET read = 1 WHERE username = ? AND read = 0')
        .run(user.username);
      return { success: true, updated: result.changes };
    }

    if (body.ids && body.ids.length > 0) {
      // Mark specific notifications as read
      const placeholders = body.ids.map(() => '?').join(',');
      const result = db
        .prepare(`UPDATE notifications SET read = 1 WHERE id IN (${placeholders}) AND username = ?`)
        .run(...body.ids, user.username);
      return { success: true, updated: result.changes };
    }

    return reply.status(400).send({ error: 'Provide either "ids" or "all: true"' });
  });

  // Delete a notification
  app.delete<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const user = request.user;
    const db = getDb();

    const result = db
      .prepare('DELETE FROM notifications WHERE id = ? AND username = ?')
      .run(request.params.id, user.username);

    if (result.changes === 0) {
      return reply.status(404).send({ error: 'Notification not found' });
    }

    return { success: true, deleted: request.params.id };
  });

  // Get unread count only
  app.get('/count', async (request, reply) => {
    const user = request.user;
    const db = getDb();

    const result = db
      .prepare('SELECT COUNT(*) as count FROM notifications WHERE username = ? AND read = 0')
      .get(user.username) as { count: number };

    return { unreadCount: result.count };
  });
};
