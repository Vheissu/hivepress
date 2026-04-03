import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import { resolve } from 'path';
import { config } from './config.js';
import { initDatabase } from './database/init.js';
import { authRoutes } from './routes/auth.js';
import { configRoutes } from './routes/config.js';
import { draftRoutes } from './routes/drafts.js';
import { templateRoutes } from './routes/templates.js';
import { scheduledPostRoutes } from './routes/scheduled-posts.js';
import { notificationRoutes } from './routes/notifications.js';
import { moderationRoutes } from './routes/moderation.js';
import { analyticsRoutes } from './routes/analytics.js';
import { pluginRoutes } from './routes/plugins.js';
import { themeRoutes } from './routes/themes.js';
import { searchRoutes } from './routes/search.js';
import { imageProxyRoutes } from './routes/image-proxy.js';

async function start() {
  const app = Fastify({ logger: true });

  // Register plugins
  await app.register(cors, { origin: true });
  await app.register(jwt, { secret: config.jwtSecret });
  await app.register(rateLimit, { max: 100, timeWindow: '1 minute' });

  // Initialize database
  await initDatabase();

  // Decorate with auth helper
  app.decorate('authenticate', async (request: any, reply: any) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      reply.status(401).send({ error: 'Unauthorized' });
    }
  });

  // Register API routes
  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(configRoutes, { prefix: '/api/config' });
  await app.register(draftRoutes, { prefix: '/api/drafts' });
  await app.register(templateRoutes, { prefix: '/api/templates' });
  await app.register(scheduledPostRoutes, { prefix: '/api/scheduled-posts' });
  await app.register(notificationRoutes, { prefix: '/api/notifications' });
  await app.register(moderationRoutes, { prefix: '/api/moderation' });
  await app.register(analyticsRoutes, { prefix: '/api/analytics' });
  await app.register(pluginRoutes, { prefix: '/api/plugins' });
  await app.register(themeRoutes, { prefix: '/api/themes' });
  await app.register(searchRoutes, { prefix: '/api/search' });
  await app.register(imageProxyRoutes, { prefix: '/api/image-proxy' });

  // Serve frontend in production
  if (config.nodeEnv === 'production') {
    await app.register(fastifyStatic, {
      root: resolve(import.meta.dirname, '../../frontend/dist'),
      prefix: '/',
    });
    // SPA fallback
    app.setNotFoundHandler((request, reply) => {
      if (!request.url.startsWith('/api/')) {
        return reply.sendFile('index.html');
      }
      reply.status(404).send({ error: 'Not found' });
    });
  }

  await app.listen({ port: config.port, host: '0.0.0.0' });
  console.log(`HivePress backend running on port ${config.port}`);
}

start();
