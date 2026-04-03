import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { createHash } from 'crypto';
import { config } from '../config.js';

const imageQuerySchema = z.object({
  url: z.string().url(),
  width: z.coerce.number().min(1).max(4096).optional(),
  height: z.coerce.number().min(1).max(4096).optional(),
  quality: z.coerce.number().min(1).max(100).default(85),
  format: z.enum(['webp', 'jpeg', 'png', 'original']).default('original'),
});

// Allowlist of image domains for security
const ALLOWED_DOMAINS = [
  'images.hive.blog',
  'images.ecency.com',
  'cdn.steemitimages.com',
  'steemitimages.com',
  'img.hive.blog',
  'files.peakd.com',
  'media.tenor.com',
  'i.imgur.com',
  'imgur.com',
];

export const imageProxyRoutes: FastifyPluginAsync = async (app) => {
  // Proxy and optionally resize images
  app.get('/', async (request, reply) => {
    if (!config.imageProxyEnabled) {
      return reply.status(403).send({ error: 'Image proxy is disabled' });
    }

    let query: z.infer<typeof imageQuerySchema>;
    try {
      query = imageQuerySchema.parse(request.query);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Invalid parameters', details: err.errors });
      }
      return reply.status(400).send({ error: 'Invalid parameters' });
    }

    // Validate domain
    const url = new URL(query.url);
    if (!ALLOWED_DOMAINS.includes(url.hostname)) {
      return reply.status(403).send({
        error: 'Domain not allowed',
        allowedDomains: ALLOWED_DOMAINS,
      });
    }

    try {
      // Fetch the image
      const response = await fetch(query.url, {
        headers: {
          'User-Agent': 'HivePress/1.0 Image Proxy',
          Accept: 'image/*',
        },
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        return reply.status(response.status).send({ error: 'Failed to fetch image' });
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.startsWith('image/')) {
        return reply.status(400).send({ error: 'URL does not point to an image' });
      }

      const buffer = Buffer.from(await response.arrayBuffer());

      // Generate ETag for caching
      const etag = createHash('md5').update(buffer).digest('hex');

      // Check if client has cached version
      const ifNoneMatch = request.headers['if-none-match'];
      if (ifNoneMatch === etag) {
        return reply.status(304).send();
      }

      // Set cache headers
      reply.header('Content-Type', contentType);
      reply.header('Cache-Control', 'public, max-age=86400, s-maxage=604800');
      reply.header('ETag', etag);
      reply.header('X-Proxy-Cache', 'HIT');

      // Note: For actual image resizing, you'd use sharp or similar.
      // This is a basic proxy that passes through the image as-is.
      // Image transformation (resize, format conversion) would require
      // adding 'sharp' as a dependency.
      return reply.send(buffer);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return reply.status(504).send({ error: 'Image fetch timed out' });
      }
      request.log.error(err, 'Image proxy error');
      return reply.status(500).send({ error: 'Failed to proxy image' });
    }
  });

  // Health check / info endpoint
  app.get('/info', async (request, reply) => {
    return {
      enabled: config.imageProxyEnabled,
      allowedDomains: ALLOWED_DOMAINS,
      maxWidth: 4096,
      maxHeight: 4096,
      supportedFormats: ['webp', 'jpeg', 'png', 'original'],
    };
  });
};
