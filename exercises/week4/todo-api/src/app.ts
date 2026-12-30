import Fastify from 'fastify';

import storePlugin from './plugins/store.ts';
import timingPlugin from './plugins/timing.ts';
import todoRoutes from './routes/todos.ts';
import adminRoutes from './routes/admin.ts';

export interface BuildAppOptions {
  logger?: boolean;
  apiKey?: string;
}

export async function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({
    logger: options.logger ?? false,
  });

  await app.register(storePlugin);
  await app.register(timingPlugin);

  await app.register(todoRoutes, {
    prefix: '/todos',
  });

  await app.register(adminRoutes, {
    prefix: '/admin',
    apiKey: options.apiKey ?? 'dev-key',
  });

  return app;
}
