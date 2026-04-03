import { FastifyRequest, FastifyReply } from 'fastify';

export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch (err) {
    return reply.status(401).send({ error: 'Unauthorized' });
  }
}

export async function requireAdmin(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
    const user = request.user as { username: string; role: string };
    if (user.role !== 'admin') {
      return reply.status(403).send({ error: 'Forbidden' });
    }
  } catch (err) {
    return reply.status(401).send({ error: 'Unauthorized' });
  }
}

export async function requireModerator(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
    const user = request.user as { username: string; role: string };
    if (user.role !== 'admin' && user.role !== 'moderator') {
      return reply.status(403).send({ error: 'Forbidden' });
    }
  } catch (err) {
    return reply.status(401).send({ error: 'Unauthorized' });
  }
}
