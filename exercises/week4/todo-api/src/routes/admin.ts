import type { FastifyPluginAsync } from 'fastify';
import { HttpError } from '../httpError.ts';

interface AdminOptions {
  apiKey: string;
}

const adminRoutes: FastifyPluginAsync<AdminOptions> = async (app, opts) => {
  app.addHook('onRequest', async (req) => {
    if (req.headers['x-api-key'] !== opts.apiKey) {
      throw new HttpError(401, 'Unauthorized');
    }
  });

  app.delete('/todos', async (_req, reply) => {
    const current = app.store.get();

    app.store.set({
      ...current,
      items: [],
    });

    return reply.code(204).send();
  });
};

export default adminRoutes;
