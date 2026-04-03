import { FastifyPluginAsync } from 'fastify';
import { Client, Signature, PublicKey, cryptoUtils } from '@hiveio/dhive';
import { randomBytes } from 'crypto';
import { z } from 'zod';
import { config } from '../config.js';
import { getDb } from '../database/db.js';

const challenges = new Map<string, { challenge: string; expires: number }>();

// Clean up expired challenges periodically
setInterval(() => {
  const now = Date.now();
  for (const [id, entry] of challenges.entries()) {
    if (entry.expires < now) {
      challenges.delete(id);
    }
  }
}, 60 * 1000);

const verifySchema = z.object({
  username: z.string().min(3).max(16),
  signature: z.string(),
  challenge: z.string(),
});

export const authRoutes: FastifyPluginAsync = async (app) => {
  const client = new Client(config.rpcNodes);

  // Generate a challenge for authentication
  app.post('/challenge', async (request, reply) => {
    const challenge = randomBytes(32).toString('hex');
    const id = randomBytes(16).toString('hex');
    challenges.set(id, { challenge, expires: Date.now() + 5 * 60 * 1000 });
    return { id, challenge };
  });

  // Verify signature and issue JWT
  app.post('/verify', async (request, reply) => {
    let body: z.infer<typeof verifySchema>;
    try {
      body = verifySchema.parse(request.body);
    } catch (err) {
      return reply.status(400).send({ error: 'Invalid request body' });
    }

    // Find and validate challenge
    let validChallenge = false;
    let challengeId = '';
    for (const [id, entry] of challenges.entries()) {
      if (entry.challenge === body.challenge && entry.expires > Date.now()) {
        validChallenge = true;
        challengeId = id;
        break;
      }
    }
    if (!validChallenge) {
      return reply.status(400).send({ error: 'Invalid or expired challenge' });
    }
    challenges.delete(challengeId);

    try {
      // Get account's posting key from blockchain
      const [account] = await client.database.getAccounts([body.username]);
      if (!account) {
        return reply.status(404).send({ error: 'Account not found' });
      }

      // Verify signature against posting key
      const hash = cryptoUtils.sha256(body.challenge);
      const sig = Signature.fromString(body.signature);
      const recoveredKey = sig.recover(hash).toString();

      const postingKeyAuths = account.posting.key_auths.map(
        ([key]: [string | PublicKey, number]) => key.toString()
      );
      if (!postingKeyAuths.includes(recoveredKey)) {
        return reply.status(401).send({ error: 'Invalid signature' });
      }

      // Upsert user in local DB
      const db = getDb();
      const now = new Date().toISOString();
      db.prepare(`
        INSERT INTO users (username, last_seen) VALUES (?, ?)
        ON CONFLICT(username) DO UPDATE SET last_seen = ?
      `).run(body.username, now, now);

      // Check if user is banned
      const user = db.prepare('SELECT role, is_banned FROM users WHERE username = ?').get(body.username) as {
        role: string;
        is_banned: number;
      } | undefined;

      if (user?.is_banned) {
        return reply.status(403).send({ error: 'Account is banned' });
      }

      // Issue JWT
      const token = app.jwt.sign(
        {
          username: body.username,
          role: user?.role || 'member',
        },
        { expiresIn: '24h' }
      );

      return { token, username: body.username, role: user?.role || 'member' };
    } catch (err) {
      request.log.error(err, 'Authentication failed');
      return reply.status(500).send({ error: 'Authentication failed' });
    }
  });

  // Get current user info (requires auth)
  app.get('/me', { preHandler: [app.authenticate] }, async (request, reply) => {
    const user = request.user;
    const db = getDb();
    const dbUser = db.prepare('SELECT username, role, last_seen, is_banned FROM users WHERE username = ?').get(
      user.username
    ) as { username: string; role: string; last_seen: string; is_banned: number } | undefined;

    if (!dbUser) {
      return reply.status(404).send({ error: 'User not found' });
    }

    return {
      username: dbUser.username,
      role: dbUser.role,
      lastSeen: dbUser.last_seen,
      isBanned: !!dbUser.is_banned,
    };
  });
};
