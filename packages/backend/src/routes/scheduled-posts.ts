import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import { getDb } from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';

const createScheduledPostSchema = z.object({
  title: z.string().min(1).max(256),
  body: z.string().min(1),
  tags: z.array(z.string()).min(1).max(10),
  community: z.string().optional(),
  publish_at: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid date format',
  }),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

const updateScheduledPostSchema = z.object({
  title: z.string().min(1).max(256).optional(),
  body: z.string().min(1).optional(),
  tags: z.array(z.string()).min(1).max(10).optional(),
  community: z.string().optional(),
  publish_at: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), {
      message: 'Invalid date format',
    })
    .optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const scheduledPostRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', requireAuth);

  // List user's scheduled posts
  app.get('/', async (request, reply) => {
    const user = request.user;
    const db = getDb();

    const posts = db
      .prepare('SELECT * FROM scheduled_posts WHERE username = ? ORDER BY publish_at ASC')
      .all(user.username) as any[];

    return {
      scheduledPosts: posts.map((p) => ({
        ...p,
        tags: p.tags ? JSON.parse(p.tags) : [],
        metadata: p.metadata ? JSON.parse(p.metadata) : {},
      })),
    };
  });

  // Get a specific scheduled post
  app.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const user = request.user;
    const db = getDb();

    const post = db.prepare('SELECT * FROM scheduled_posts WHERE id = ? AND username = ?').get(
      request.params.id,
      user.username
    ) as any;

    if (!post) {
      return reply.status(404).send({ error: 'Scheduled post not found' });
    }

    return {
      ...post,
      tags: post.tags ? JSON.parse(post.tags) : [],
      metadata: post.metadata ? JSON.parse(post.metadata) : {},
    };
  });

  // Schedule a new post
  app.post('/', async (request, reply) => {
    const user = request.user;
    let body: z.infer<typeof createScheduledPostSchema>;
    try {
      body = createScheduledPostSchema.parse(request.body);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Invalid request body', details: err.errors });
      }
      return reply.status(400).send({ error: 'Invalid request body' });
    }

    // Validate that publish_at is in the future
    const publishAt = new Date(body.publish_at);
    if (publishAt <= new Date()) {
      return reply.status(400).send({ error: 'Publish date must be in the future' });
    }

    const db = getDb();
    const id = randomUUID();
    const now = new Date().toISOString();
    const tags = JSON.stringify(body.tags);
    const metadata = body.metadata ? JSON.stringify(body.metadata) : null;

    db.prepare(`
      INSERT INTO scheduled_posts (id, username, title, body, tags, community, publish_at, status, metadata, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
    `).run(id, user.username, body.title, body.body, tags, body.community || null, body.publish_at, metadata, now);

    return {
      id,
      username: user.username,
      title: body.title,
      body: body.body,
      tags: body.tags,
      community: body.community || null,
      publish_at: body.publish_at,
      status: 'pending',
      metadata: body.metadata || {},
      created_at: now,
    };
  });

  // Update a scheduled post
  app.put<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const user = request.user;
    let body: z.infer<typeof updateScheduledPostSchema>;
    try {
      body = updateScheduledPostSchema.parse(request.body);
    } catch (err) {
      return reply.status(400).send({ error: 'Invalid request body' });
    }

    const db = getDb();
    const existing = db.prepare('SELECT * FROM scheduled_posts WHERE id = ? AND username = ? AND status = ?').get(
      request.params.id,
      user.username,
      'pending'
    ) as any;

    if (!existing) {
      return reply.status(404).send({ error: 'Scheduled post not found or already published' });
    }

    if (body.publish_at) {
      const publishAt = new Date(body.publish_at);
      if (publishAt <= new Date()) {
        return reply.status(400).send({ error: 'Publish date must be in the future' });
      }
    }

    const updates: Record<string, any> = {};
    if (body.title !== undefined) updates.title = body.title;
    if (body.body !== undefined) updates.body = body.body;
    if (body.tags !== undefined) updates.tags = JSON.stringify(body.tags);
    if (body.community !== undefined) updates.community = body.community;
    if (body.publish_at !== undefined) updates.publish_at = body.publish_at;
    if (body.metadata !== undefined) updates.metadata = JSON.stringify(body.metadata);

    if (Object.keys(updates).length === 0) {
      return reply.status(400).send({ error: 'No fields to update' });
    }

    const setClauses = Object.keys(updates)
      .map((key) => `${key} = ?`)
      .join(', ');
    const values = Object.values(updates);

    db.prepare(`UPDATE scheduled_posts SET ${setClauses} WHERE id = ? AND username = ?`).run(
      ...values,
      request.params.id,
      user.username
    );

    const updated = db.prepare('SELECT * FROM scheduled_posts WHERE id = ?').get(request.params.id) as any;
    return {
      ...updated,
      tags: updated.tags ? JSON.parse(updated.tags) : [],
      metadata: updated.metadata ? JSON.parse(updated.metadata) : {},
    };
  });

  // Cancel (delete) a scheduled post
  app.delete<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const user = request.user;
    const db = getDb();

    const result = db
      .prepare('DELETE FROM scheduled_posts WHERE id = ? AND username = ? AND status = ?')
      .run(request.params.id, user.username, 'pending');

    if (result.changes === 0) {
      return reply.status(404).send({ error: 'Scheduled post not found or already published' });
    }

    return { success: true, deleted: request.params.id };
  });
};
