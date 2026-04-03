import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { getDb } from '../database/db.js';

const searchQuerySchema = z.object({
  q: z.string().min(1).max(256),
  community: z.string().optional(),
  author: z.string().optional(),
  tag: z.string().optional(),
  limit: z.coerce.number().min(1).max(50).default(20),
  offset: z.coerce.number().min(0).default(0),
  sort: z.enum(['relevance', 'date']).default('relevance'),
});

export const searchRoutes: FastifyPluginAsync = async (app) => {
  // Full-text search
  app.get('/', async (request, reply) => {
    let query: z.infer<typeof searchQuerySchema>;
    try {
      query = searchQuerySchema.parse(request.query);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Invalid search parameters', details: err.errors });
      }
      return reply.status(400).send({ error: 'Invalid search parameters' });
    }

    const db = getDb();
    const searchTerm = `%${query.q}%`;

    let sql = `
      SELECT author, permlink, title, body_text, tags, community, created_at
      FROM search_index
      WHERE (title LIKE ? OR body_text LIKE ?)
    `;
    const params: any[] = [searchTerm, searchTerm];

    if (query.community) {
      sql += ' AND community = ?';
      params.push(query.community);
    }

    if (query.author) {
      sql += ' AND author = ?';
      params.push(query.author);
    }

    if (query.tag) {
      sql += ' AND tags LIKE ?';
      params.push(`%${query.tag}%`);
    }

    if (query.sort === 'date') {
      sql += ' ORDER BY created_at DESC';
    } else {
      // Simple relevance: title matches rank higher
      sql += ` ORDER BY
        CASE WHEN title LIKE ? THEN 0 ELSE 1 END,
        created_at DESC`;
      params.push(searchTerm);
    }

    sql += ' LIMIT ? OFFSET ?';
    params.push(query.limit, query.offset);

    const results = db.prepare(sql).all(...params) as any[];

    // Get total count for pagination
    let countSql = `
      SELECT COUNT(*) as total
      FROM search_index
      WHERE (title LIKE ? OR body_text LIKE ?)
    `;
    const countParams: any[] = [searchTerm, searchTerm];

    if (query.community) {
      countSql += ' AND community = ?';
      countParams.push(query.community);
    }
    if (query.author) {
      countSql += ' AND author = ?';
      countParams.push(query.author);
    }
    if (query.tag) {
      countSql += ' AND tags LIKE ?';
      countParams.push(`%${query.tag}%`);
    }

    const totalResult = db.prepare(countSql).get(...countParams) as { total: number };

    return {
      results: results.map((r) => ({
        ...r,
        tags: r.tags ? JSON.parse(r.tags) : [],
        // Provide a snippet of the body text
        snippet: r.body_text
          ? r.body_text.substring(0, 200) + (r.body_text.length > 200 ? '...' : '')
          : '',
      })),
      total: totalResult.total,
      query: query.q,
      limit: query.limit,
      offset: query.offset,
    };
  });

  // Index a post (used internally or by admin)
  app.post('/index', async (request, reply) => {
    // Verify auth - only allow authenticated users
    try {
      await request.jwtVerify();
    } catch {
      return reply.status(401).send({ error: 'Unauthorized' });
    }

    const user = request.user as { username: string; role: string };
    if (user.role !== 'admin') {
      return reply.status(403).send({ error: 'Forbidden' });
    }

    const indexSchema = z.object({
      author: z.string(),
      permlink: z.string(),
      title: z.string(),
      body_text: z.string(),
      tags: z.array(z.string()).default([]),
      community: z.string().optional(),
      created_at: z.string().optional(),
    });

    let body: z.infer<typeof indexSchema>;
    try {
      body = indexSchema.parse(request.body);
    } catch (err) {
      return reply.status(400).send({ error: 'Invalid request body' });
    }

    const db = getDb();
    const now = body.created_at || new Date().toISOString();

    db.prepare(`
      INSERT INTO search_index (author, permlink, title, body_text, tags, community, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(author, permlink) DO UPDATE SET
        title = excluded.title,
        body_text = excluded.body_text,
        tags = excluded.tags,
        community = excluded.community,
        created_at = excluded.created_at
    `).run(body.author, body.permlink, body.title, body.body_text, JSON.stringify(body.tags), body.community || null, now);

    return { success: true, indexed: `${body.author}/${body.permlink}` };
  });

  // Remove from index (admin only)
  app.delete<{ Params: { author: string; permlink: string } }>(
    '/index/:author/:permlink',
    async (request, reply) => {
      try {
        await request.jwtVerify();
      } catch {
        return reply.status(401).send({ error: 'Unauthorized' });
      }

      const user = request.user as { username: string; role: string };
      if (user.role !== 'admin') {
        return reply.status(403).send({ error: 'Forbidden' });
      }

      const db = getDb();
      const result = db
        .prepare('DELETE FROM search_index WHERE author = ? AND permlink = ?')
        .run(request.params.author, request.params.permlink);

      if (result.changes === 0) {
        return reply.status(404).send({ error: 'Post not found in index' });
      }

      return { success: true, removed: `${request.params.author}/${request.params.permlink}` };
    }
  );
};
