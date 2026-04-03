import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { getDb } from '../database/db.js';
import { requireAdmin } from '../middleware/auth.js';

const installPluginSchema = z.object({
  plugin_id: z.string().min(1).max(128),
  config: z.record(z.string(), z.unknown()).optional(),
});

const togglePluginSchema = z.object({
  plugin_id: z.string().min(1).max(128),
  enabled: z.boolean(),
});

const updatePluginConfigSchema = z.object({
  plugin_id: z.string().min(1).max(128),
  config: z.record(z.string(), z.unknown()),
});

// Built-in available plugins registry
const availablePlugins = [
  {
    id: 'markdown-extended',
    name: 'Extended Markdown',
    description: 'Adds support for tables, footnotes, and other extended markdown features',
    version: '1.0.0',
    author: 'HivePress',
  },
  {
    id: 'seo-tools',
    name: 'SEO Tools',
    description: 'Adds meta tags, structured data, and sitemap generation',
    version: '1.0.0',
    author: 'HivePress',
  },
  {
    id: 'comment-moderation',
    name: 'Comment Moderation',
    description: 'Automatic comment filtering and moderation tools',
    version: '1.0.0',
    author: 'HivePress',
  },
  {
    id: 'social-sharing',
    name: 'Social Sharing',
    description: 'Adds social media sharing buttons to posts',
    version: '1.0.0',
    author: 'HivePress',
  },
  {
    id: 'reading-time',
    name: 'Reading Time',
    description: 'Displays estimated reading time on posts',
    version: '1.0.0',
    author: 'HivePress',
  },
  {
    id: 'table-of-contents',
    name: 'Table of Contents',
    description: 'Auto-generates table of contents from headings',
    version: '1.0.0',
    author: 'HivePress',
  },
  {
    id: 'analytics-dashboard',
    name: 'Analytics Dashboard',
    description: 'Enhanced analytics with charts and detailed metrics',
    version: '1.0.0',
    author: 'HivePress',
  },
  {
    id: 'custom-css',
    name: 'Custom CSS',
    description: 'Add custom CSS to your site',
    version: '1.0.0',
    author: 'HivePress',
  },
];

export const pluginRoutes: FastifyPluginAsync = async (app) => {
  // List all available plugins (admin only)
  app.get('/', { preHandler: [requireAdmin] }, async (request, reply) => {
    const db = getDb();
    const installed = db.prepare('SELECT * FROM plugin_state').all() as {
      plugin_id: string;
      enabled: number;
      config: string | null;
    }[];

    const installedMap = new Map(installed.map((p) => [p.plugin_id, p]));

    const plugins = availablePlugins.map((plugin) => {
      const state = installedMap.get(plugin.id);
      return {
        ...plugin,
        installed: !!state,
        enabled: state ? !!state.enabled : false,
        config: state?.config ? JSON.parse(state.config) : {},
      };
    });

    return { plugins };
  });

  // List installed plugins (admin only)
  app.get('/installed', { preHandler: [requireAdmin] }, async (request, reply) => {
    const db = getDb();
    const installed = db.prepare('SELECT * FROM plugin_state').all() as {
      plugin_id: string;
      enabled: number;
      config: string | null;
    }[];

    const plugins = installed.map((p) => {
      const pluginInfo = availablePlugins.find((ap) => ap.id === p.plugin_id);
      return {
        plugin_id: p.plugin_id,
        name: pluginInfo?.name || p.plugin_id,
        description: pluginInfo?.description || '',
        version: pluginInfo?.version || 'unknown',
        enabled: !!p.enabled,
        config: p.config ? JSON.parse(p.config) : {},
      };
    });

    return { plugins };
  });

  // Install a plugin (admin only)
  app.post('/install', { preHandler: [requireAdmin] }, async (request, reply) => {
    let body: z.infer<typeof installPluginSchema>;
    try {
      body = installPluginSchema.parse(request.body);
    } catch (err) {
      return reply.status(400).send({ error: 'Invalid request body' });
    }

    // Check if plugin exists in registry
    const pluginInfo = availablePlugins.find((p) => p.id === body.plugin_id);
    if (!pluginInfo) {
      return reply.status(404).send({ error: 'Plugin not found in registry' });
    }

    const db = getDb();

    // Check if already installed
    const existing = db.prepare('SELECT * FROM plugin_state WHERE plugin_id = ?').get(body.plugin_id);
    if (existing) {
      return reply.status(409).send({ error: 'Plugin already installed' });
    }

    const configStr = body.config ? JSON.stringify(body.config) : '{}';
    db.prepare('INSERT INTO plugin_state (plugin_id, enabled, config) VALUES (?, 0, ?)').run(
      body.plugin_id,
      configStr
    );

    return {
      success: true,
      plugin_id: body.plugin_id,
      name: pluginInfo.name,
      enabled: false,
    };
  });

  // Uninstall a plugin (admin only)
  app.post('/uninstall', { preHandler: [requireAdmin] }, async (request, reply) => {
    const body = request.body as { plugin_id?: string };
    if (!body.plugin_id) {
      return reply.status(400).send({ error: 'plugin_id is required' });
    }

    const db = getDb();
    const result = db.prepare('DELETE FROM plugin_state WHERE plugin_id = ?').run(body.plugin_id);

    if (result.changes === 0) {
      return reply.status(404).send({ error: 'Plugin not installed' });
    }

    return { success: true, uninstalled: body.plugin_id };
  });

  // Enable/disable a plugin (admin only)
  app.post('/toggle', { preHandler: [requireAdmin] }, async (request, reply) => {
    let body: z.infer<typeof togglePluginSchema>;
    try {
      body = togglePluginSchema.parse(request.body);
    } catch (err) {
      return reply.status(400).send({ error: 'Invalid request body' });
    }

    const db = getDb();
    const existing = db.prepare('SELECT * FROM plugin_state WHERE plugin_id = ?').get(body.plugin_id) as any;

    if (!existing) {
      return reply.status(404).send({ error: 'Plugin not installed' });
    }

    db.prepare('UPDATE plugin_state SET enabled = ? WHERE plugin_id = ?').run(body.enabled ? 1 : 0, body.plugin_id);

    return { success: true, plugin_id: body.plugin_id, enabled: body.enabled };
  });

  // Update plugin config (admin only)
  app.put('/config', { preHandler: [requireAdmin] }, async (request, reply) => {
    let body: z.infer<typeof updatePluginConfigSchema>;
    try {
      body = updatePluginConfigSchema.parse(request.body);
    } catch (err) {
      return reply.status(400).send({ error: 'Invalid request body' });
    }

    const db = getDb();
    const existing = db.prepare('SELECT * FROM plugin_state WHERE plugin_id = ?').get(body.plugin_id) as any;

    if (!existing) {
      return reply.status(404).send({ error: 'Plugin not installed' });
    }

    db.prepare('UPDATE plugin_state SET config = ? WHERE plugin_id = ?').run(
      JSON.stringify(body.config),
      body.plugin_id
    );

    return { success: true, plugin_id: body.plugin_id, config: body.config };
  });
};
