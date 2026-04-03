import { FastifyPluginAsync } from 'fastify';
import { getDb } from '../database/db.js';
import { requireAdmin } from '../middleware/auth.js';
import {
  parseStoredValue,
  serializeConfigValue,
  updateConfigSchema,
} from './config-helpers.js';

export const configRoutes: FastifyPluginAsync = async (app) => {
  // Get all site configuration (public)
  app.get('/', async (request, reply) => {
    const db = getDb();
    const rows = db.prepare('SELECT key, value FROM site_config').all() as {
      key: string;
      value: string;
    }[];

    const configMap: Record<string, unknown> = {};
    for (const row of rows) {
      configMap[row.key] = parseStoredValue(row.value);
    }

    return configMap;
  });

  // Get a specific config value (public)
  app.get<{ Params: { key: string } }>('/:key', async (request, reply) => {
    const db = getDb();
    const row = db.prepare('SELECT value FROM site_config WHERE key = ?').get(request.params.key) as {
      value: string;
    } | undefined;

    if (!row) {
      return reply.status(404).send({ error: 'Config key not found' });
    }

    return { key: request.params.key, value: parseStoredValue(row.value) };
  });

  // Update site configuration (admin only)
  app.put('/', { preHandler: [requireAdmin] }, async (request, reply) => {
    let body: Record<string, unknown>;
    try {
      body = updateConfigSchema.parse(request.body);
    } catch (err) {
      return reply.status(400).send({ error: 'Invalid request body. Expected an object of JSON-serializable key-value pairs.' });
    }

    const db = getDb();
    const upsert = db.prepare(`
      INSERT INTO site_config (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = ?
    `);

    const transaction = db.transaction((entries: [string, unknown][]) => {
      for (const [key, value] of entries) {
        const serialized = serializeConfigValue(value);
        upsert.run(key, serialized, serialized);
      }
    });

    transaction(Object.entries(body));

    return { success: true, updated: Object.keys(body) };
  });

  // Delete a config key (admin only)
  app.delete<{ Params: { key: string } }>('/:key', { preHandler: [requireAdmin] }, async (request, reply) => {
    const db = getDb();
    const result = db.prepare('DELETE FROM site_config WHERE key = ?').run(request.params.key);

    if (result.changes === 0) {
      return reply.status(404).send({ error: 'Config key not found' });
    }

    return { success: true, deleted: request.params.key };
  });
};
