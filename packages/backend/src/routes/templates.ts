import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import { getDb } from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';

const createTemplateSchema = z.object({
  name: z.string().min(1).max(128),
  body: z.string(),
  tags: z.array(z.string()).default([]),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

const updateTemplateSchema = z.object({
  name: z.string().min(1).max(128).optional(),
  body: z.string().optional(),
  tags: z.array(z.string()).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const templateRoutes: FastifyPluginAsync = async (app) => {
  // All template routes require authentication
  app.addHook('preHandler', requireAuth);

  // List user's templates
  app.get('/', async (request, reply) => {
    const user = request.user;
    const db = getDb();

    const templates = db
      .prepare('SELECT * FROM templates WHERE username = ? ORDER BY created_at DESC')
      .all(user.username) as any[];

    return {
      templates: templates.map((t) => ({
        ...t,
        tags: t.tags ? JSON.parse(t.tags) : [],
        metadata: t.metadata ? JSON.parse(t.metadata) : {},
      })),
    };
  });

  // Get a specific template
  app.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const user = request.user;
    const db = getDb();

    const template = db.prepare('SELECT * FROM templates WHERE id = ? AND username = ?').get(
      request.params.id,
      user.username
    ) as any;

    if (!template) {
      return reply.status(404).send({ error: 'Template not found' });
    }

    return {
      ...template,
      tags: template.tags ? JSON.parse(template.tags) : [],
      metadata: template.metadata ? JSON.parse(template.metadata) : {},
    };
  });

  // Create a template
  app.post('/', async (request, reply) => {
    const user = request.user;
    let body: z.infer<typeof createTemplateSchema>;
    try {
      body = createTemplateSchema.parse(request.body);
    } catch (err) {
      return reply.status(400).send({ error: 'Invalid request body' });
    }

    const db = getDb();
    const id = randomUUID();
    const now = new Date().toISOString();
    const tags = JSON.stringify(body.tags);
    const metadata = body.metadata ? JSON.stringify(body.metadata) : null;

    db.prepare(`
      INSERT INTO templates (id, username, name, body, tags, metadata, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, user.username, body.name, body.body, tags, metadata, now);

    return {
      id,
      username: user.username,
      name: body.name,
      body: body.body,
      tags: body.tags,
      metadata: body.metadata || {},
      created_at: now,
    };
  });

  // Update a template
  app.put<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const user = request.user;
    let body: z.infer<typeof updateTemplateSchema>;
    try {
      body = updateTemplateSchema.parse(request.body);
    } catch (err) {
      return reply.status(400).send({ error: 'Invalid request body' });
    }

    const db = getDb();
    const existing = db.prepare('SELECT * FROM templates WHERE id = ? AND username = ?').get(
      request.params.id,
      user.username
    ) as any;

    if (!existing) {
      return reply.status(404).send({ error: 'Template not found' });
    }

    const updates: Record<string, any> = {};
    if (body.name !== undefined) updates.name = body.name;
    if (body.body !== undefined) updates.body = body.body;
    if (body.tags !== undefined) updates.tags = JSON.stringify(body.tags);
    if (body.metadata !== undefined) updates.metadata = JSON.stringify(body.metadata);

    if (Object.keys(updates).length === 0) {
      return reply.status(400).send({ error: 'No fields to update' });
    }

    const setClauses = Object.keys(updates)
      .map((key) => `${key} = ?`)
      .join(', ');
    const values = Object.values(updates);

    db.prepare(`UPDATE templates SET ${setClauses} WHERE id = ? AND username = ?`).run(
      ...values,
      request.params.id,
      user.username
    );

    const updated = db.prepare('SELECT * FROM templates WHERE id = ?').get(request.params.id) as any;
    return {
      ...updated,
      tags: updated.tags ? JSON.parse(updated.tags) : [],
      metadata: updated.metadata ? JSON.parse(updated.metadata) : {},
    };
  });

  // Delete a template
  app.delete<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const user = request.user;
    const db = getDb();

    const result = db.prepare('DELETE FROM templates WHERE id = ? AND username = ?').run(
      request.params.id,
      user.username
    );

    if (result.changes === 0) {
      return reply.status(404).send({ error: 'Template not found' });
    }

    return { success: true, deleted: request.params.id };
  });
};
