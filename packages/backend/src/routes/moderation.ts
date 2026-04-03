import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import { getDb } from '../database/db.js';
import { requireModerator, requireAdmin } from '../middleware/auth.js';

const modActionSchema = z.object({
  action: z.enum(['mute', 'unmute', 'ban', 'unban', 'flag', 'hide', 'pin', 'unpin']),
  target_username: z.string().optional(),
  target_permlink: z.string().optional(),
  reason: z.string().max(500).optional(),
});

const modRuleSchema = z.object({
  type: z.enum(['keyword', 'regex', 'user', 'domain']),
  value: z.string().min(1),
  action: z.enum(['flag', 'hide', 'mute', 'notify']),
  enabled: z.boolean().default(true),
});

export const moderationRoutes: FastifyPluginAsync = async (app) => {
  // Get moderation queue (mod/admin only)
  app.get('/queue', { preHandler: [requireModerator] }, async (request, reply) => {
    const db = getDb();
    const query = request.query as { limit?: string; offset?: string };
    const limit = Math.min(parseInt(query.limit || '50'), 100);
    const offset = parseInt(query.offset || '0');

    // Get recent mod actions with pending items
    const actions = db
      .prepare(
        `SELECT * FROM mod_actions
         ORDER BY created_at DESC
         LIMIT ? OFFSET ?`
      )
      .all(limit, offset) as any[];

    const total = db.prepare('SELECT COUNT(*) as count FROM mod_actions').get() as { count: number };

    return {
      actions,
      total: total.count,
      limit,
      offset,
    };
  });

  // Take a moderation action (mod/admin only)
  app.post('/action', { preHandler: [requireModerator] }, async (request, reply) => {
    const user = request.user;
    let body: z.infer<typeof modActionSchema>;
    try {
      body = modActionSchema.parse(request.body);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Invalid request body', details: err.errors });
      }
      return reply.status(400).send({ error: 'Invalid request body' });
    }

    if (!body.target_username && !body.target_permlink) {
      return reply.status(400).send({ error: 'Must provide target_username or target_permlink' });
    }

    const db = getDb();
    const id = randomUUID();
    const now = new Date().toISOString();

    // Record the mod action
    db.prepare(`
      INSERT INTO mod_actions (id, moderator, action, target_username, target_permlink, reason, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, user.username, body.action, body.target_username || null, body.target_permlink || null, body.reason || null, now);

    // Apply user-level actions
    if (body.target_username) {
      if (body.action === 'ban') {
        db.prepare('UPDATE users SET is_banned = 1 WHERE username = ?').run(body.target_username);
      } else if (body.action === 'unban') {
        db.prepare('UPDATE users SET is_banned = 0 WHERE username = ?').run(body.target_username);
      }
    }

    return {
      id,
      moderator: user.username,
      action: body.action,
      target_username: body.target_username || null,
      target_permlink: body.target_permlink || null,
      reason: body.reason || null,
      created_at: now,
    };
  });

  // Get moderation log (mod/admin only)
  app.get('/log', { preHandler: [requireModerator] }, async (request, reply) => {
    const db = getDb();
    const query = request.query as {
      limit?: string;
      offset?: string;
      moderator?: string;
      action?: string;
    };
    const limit = Math.min(parseInt(query.limit || '50'), 100);
    const offset = parseInt(query.offset || '0');

    let sql = 'SELECT * FROM mod_actions WHERE 1=1';
    const params: any[] = [];

    if (query.moderator) {
      sql += ' AND moderator = ?';
      params.push(query.moderator);
    }
    if (query.action) {
      sql += ' AND action = ?';
      params.push(query.action);
    }

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const actions = db.prepare(sql).all(...params) as any[];

    return {
      actions,
      limit,
      offset,
    };
  });

  // --- Moderation Rules (admin only) ---

  // List mod rules
  app.get('/rules', { preHandler: [requireAdmin] }, async (request, reply) => {
    const db = getDb();
    const rules = db.prepare('SELECT * FROM mod_rules ORDER BY type, value').all() as any[];
    return { rules };
  });

  // Create a mod rule
  app.post('/rules', { preHandler: [requireAdmin] }, async (request, reply) => {
    let body: z.infer<typeof modRuleSchema>;
    try {
      body = modRuleSchema.parse(request.body);
    } catch (err) {
      return reply.status(400).send({ error: 'Invalid request body' });
    }

    const db = getDb();
    const id = randomUUID();

    db.prepare(`
      INSERT INTO mod_rules (id, type, value, action, enabled)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, body.type, body.value, body.action, body.enabled ? 1 : 0);

    return { id, ...body };
  });

  // Delete a mod rule
  app.delete<{ Params: { id: string } }>('/rules/:id', { preHandler: [requireAdmin] }, async (request, reply) => {
    const db = getDb();
    const result = db.prepare('DELETE FROM mod_rules WHERE id = ?').run(request.params.id);

    if (result.changes === 0) {
      return reply.status(404).send({ error: 'Rule not found' });
    }

    return { success: true, deleted: request.params.id };
  });

  // Toggle a mod rule
  app.post<{ Params: { id: string } }>(
    '/rules/:id/toggle',
    { preHandler: [requireAdmin] },
    async (request, reply) => {
      const db = getDb();
      const rule = db.prepare('SELECT * FROM mod_rules WHERE id = ?').get(request.params.id) as any;

      if (!rule) {
        return reply.status(404).send({ error: 'Rule not found' });
      }

      const newEnabled = rule.enabled ? 0 : 1;
      db.prepare('UPDATE mod_rules SET enabled = ? WHERE id = ?').run(newEnabled, request.params.id);

      return { id: request.params.id, enabled: !!newEnabled };
    }
  );
};
