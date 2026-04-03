import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { getDb } from '../database/db.js';
import { requireAdmin } from '../middleware/auth.js';

const activateThemeSchema = z.object({
  theme_id: z.string().min(1).max(128),
  config: z.record(z.string(), z.unknown()).optional(),
});

// Built-in themes registry
const availableThemes = [
  {
    id: 'default',
    name: 'Default',
    description: 'Clean, minimal default theme',
    version: '1.0.0',
    author: 'HivePress',
    features: ['responsive', 'dark-mode', 'customizable'],
    preview: '/themes/default/preview.png',
  },
  {
    id: 'blog',
    name: 'Blog',
    description: 'Optimized for long-form blog content',
    version: '1.0.0',
    author: 'HivePress',
    features: ['responsive', 'dark-mode', 'reading-mode', 'toc'],
    preview: '/themes/blog/preview.png',
  },
  {
    id: 'magazine',
    name: 'Magazine',
    description: 'Grid-based magazine layout with featured posts',
    version: '1.0.0',
    author: 'HivePress',
    features: ['responsive', 'dark-mode', 'featured-grid', 'categories'],
    preview: '/themes/magazine/preview.png',
  },
  {
    id: 'community',
    name: 'Community',
    description: 'Forum-style theme focused on community interaction',
    version: '1.0.0',
    author: 'HivePress',
    features: ['responsive', 'dark-mode', 'threaded-comments', 'user-profiles'],
    preview: '/themes/community/preview.png',
  },
  {
    id: 'portfolio',
    name: 'Portfolio',
    description: 'Showcase-style theme for visual content',
    version: '1.0.0',
    author: 'HivePress',
    features: ['responsive', 'dark-mode', 'image-gallery', 'masonry-grid'],
    preview: '/themes/portfolio/preview.png',
  },
];

export const themeRoutes: FastifyPluginAsync = async (app) => {
  // List all available themes (public - needed to show current theme)
  app.get('/', async (request, reply) => {
    const db = getDb();
    const activeThemeRow = db.prepare("SELECT value FROM site_config WHERE key = 'active_theme'").get() as {
      value: string;
    } | undefined;
    const activeThemeId = activeThemeRow?.value || 'default';

    // Get theme configs
    const themeConfigRow = db.prepare("SELECT value FROM site_config WHERE key = 'theme_config'").get() as {
      value: string;
    } | undefined;
    const themeConfig = themeConfigRow?.value ? JSON.parse(themeConfigRow.value) : {};

    const themes = availableThemes.map((theme) => ({
      ...theme,
      active: theme.id === activeThemeId,
      config: theme.id === activeThemeId ? themeConfig : {},
    }));

    return { themes, activeTheme: activeThemeId };
  });

  // Get active theme info (public)
  app.get('/active', async (request, reply) => {
    const db = getDb();
    const activeThemeRow = db.prepare("SELECT value FROM site_config WHERE key = 'active_theme'").get() as {
      value: string;
    } | undefined;
    const activeThemeId = activeThemeRow?.value || 'default';

    const themeConfigRow = db.prepare("SELECT value FROM site_config WHERE key = 'theme_config'").get() as {
      value: string;
    } | undefined;
    const themeConfig = themeConfigRow?.value ? JSON.parse(themeConfigRow.value) : {};

    const theme = availableThemes.find((t) => t.id === activeThemeId) || availableThemes[0];

    return {
      ...theme,
      active: true,
      config: themeConfig,
    };
  });

  // Activate a theme (admin only)
  app.post('/activate', { preHandler: [requireAdmin] }, async (request, reply) => {
    let body: z.infer<typeof activateThemeSchema>;
    try {
      body = activateThemeSchema.parse(request.body);
    } catch (err) {
      return reply.status(400).send({ error: 'Invalid request body' });
    }

    // Check if theme exists
    const theme = availableThemes.find((t) => t.id === body.theme_id);
    if (!theme) {
      return reply.status(404).send({ error: 'Theme not found' });
    }

    const db = getDb();

    // Set active theme
    db.prepare(`
      INSERT INTO site_config (key, value) VALUES ('active_theme', ?)
      ON CONFLICT(key) DO UPDATE SET value = ?
    `).run(body.theme_id, body.theme_id);

    // Set theme config if provided
    if (body.config) {
      const configStr = JSON.stringify(body.config);
      db.prepare(`
        INSERT INTO site_config (key, value) VALUES ('theme_config', ?)
        ON CONFLICT(key) DO UPDATE SET value = ?
      `).run(configStr, configStr);
    }

    return {
      success: true,
      theme: {
        ...theme,
        active: true,
        config: body.config || {},
      },
    };
  });

  // Update theme config without changing theme (admin only)
  app.put('/config', { preHandler: [requireAdmin] }, async (request, reply) => {
    const body = request.body as { config?: Record<string, unknown> };
    if (!body.config) {
      return reply.status(400).send({ error: 'config is required' });
    }

    const db = getDb();
    const configStr = JSON.stringify(body.config);

    db.prepare(`
      INSERT INTO site_config (key, value) VALUES ('theme_config', ?)
      ON CONFLICT(key) DO UPDATE SET value = ?
    `).run(configStr, configStr);

    return { success: true, config: body.config };
  });
};
