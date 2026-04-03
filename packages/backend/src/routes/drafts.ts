import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import { getDb } from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';

const createDraftSchema = z.object({
  id: z.string().optional(),
  title: z.string().max(256).default(''),
  body: z.string().default(''),
  tags: z.array(z.string()).default([]),
  community: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

const updateDraftSchema = z.object({
  title: z.string().max(256).optional(),
  body: z.string().optional(),
  tags: z.array(z.string()).optional(),
  community: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const draftRoutes: FastifyPluginAsync = async (app) => {
  // All draft routes require authentication
  app.addHook('preHandler', requireAuth);

  // List user's drafts
  app.get('/', async (request, reply) => {
    const user = request.user;
    const db = getDb();

    const drafts = db
      .prepare('SELECT * FROM drafts WHERE username = ? ORDER BY updated_at DESC')
      .all(user.username) as any[];

    return {
      drafts: drafts.map((d) => ({
        ...d,
        tags: d.tags ? JSON.parse(d.tags) : [],
        metadata: d.metadata ? JSON.parse(d.metadata) : {},
      })),
    };
  });

  // Get a specific draft
  app.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const user = request.user;
    const db = getDb();

    const draft = db.prepare('SELECT * FROM drafts WHERE id = ? AND username = ?').get(
      request.params.id,
      user.username
    ) as any;

    if (!draft) {
      return reply.status(404).send({ error: 'Draft not found' });
    }

    return {
      ...draft,
      tags: draft.tags ? JSON.parse(draft.tags) : [],
      metadata: draft.metadata ? JSON.parse(draft.metadata) : {},
    };
  });

  // Create or update a draft (upsert)
  app.post('/', async (request, reply) => {
    const user = request.user;
    let body: z.infer<typeof createDraftSchema>;
    try {
      body = createDraftSchema.parse(request.body);
    } catch (err) {
      return reply.status(400).send({ error: 'Invalid request body' });
    }

    const db = getDb();
    const id = body.id || randomUUID();
    const now = new Date().toISOString();
    const tags = JSON.stringify(body.tags);
    const metadata = body.metadata ? JSON.stringify(body.metadata) : null;

    db.prepare(`
      INSERT INTO drafts (id, username, title, body, tags, community, metadata, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        body = excluded.body,
        tags = excluded.tags,
        community = excluded.community,
        metadata = excluded.metadata,
        updated_at = excluded.updated_at
      WHERE username = ?
    `).run(id, user.username, body.title, body.body, tags, body.community || null, metadata, now, user.username);

    return {
      id,
      username: user.username,
      title: body.title,
      body: body.body,
      tags: body.tags,
      community: body.community || null,
      metadata: body.metadata || {},
      updated_at: now,
    };
  });

  // Update an existing draft
  app.put<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const user = request.user;
    let body: z.infer<typeof updateDraftSchema>;
    try {
      body = updateDraftSchema.parse(request.body);
    } catch (err) {
      return reply.status(400).send({ error: 'Invalid request body' });
    }

    const db = getDb();
    const existing = db.prepare('SELECT * FROM drafts WHERE id = ? AND username = ?').get(
      request.params.id,
      user.username
    ) as any;

    if (!existing) {
      return reply.status(404).send({ error: 'Draft not found' });
    }

    const now = new Date().toISOString();
    const updates: Record<string, any> = { updated_at: now };

    if (body.title !== undefined) updates.title = body.title;
    if (body.body !== undefined) updates.body = body.body;
    if (body.tags !== undefined) updates.tags = JSON.stringify(body.tags);
    if (body.community !== undefined) updates.community = body.community;
    if (body.metadata !== undefined) updates.metadata = JSON.stringify(body.metadata);

    const setClauses = Object.keys(updates)
      .map((key) => `${key} = ?`)
      .join(', ');
    const values = Object.values(updates);

    db.prepare(`UPDATE drafts SET ${setClauses} WHERE id = ? AND username = ?`).run(
      ...values,
      request.params.id,
      user.username
    );

    const updated = db.prepare('SELECT * FROM drafts WHERE id = ?').get(request.params.id) as any;
    return {
      ...updated,
      tags: updated.tags ? JSON.parse(updated.tags) : [],
      metadata: updated.metadata ? JSON.parse(updated.metadata) : {},
    };
  });

  // Delete a draft
  app.delete<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const user = request.user;
    const db = getDb();

    const result = db.prepare('DELETE FROM drafts WHERE id = ? AND username = ?').run(
      request.params.id,
      user.username
    );

    if (result.changes === 0) {
      return reply.status(404).send({ error: 'Draft not found' });
    }

    return { success: true, deleted: request.params.id };
  });
};
