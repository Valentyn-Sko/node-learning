
import Fastify from 'fastify';

import storePlugin from './plugins/store.ts';
import timingPlugin from './plugins/timing.ts';

import todoRoutes from './routes/todos.ts';
import adminRoutes from './routes/admin.ts';

export interface BuildAppOptions {
  logger?: boolean;
  apiKey?: string;
  coerceTypes?: boolean;
}

export async function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({
    logger: options.logger ?? false,

    ajv: {
      customOptions: {
        coerceTypes: options.coerceTypes ?? 'array',
      },
    },
  });

  app.setErrorHandler((error, req, reply) => {
  const statusCode =
    error instanceof Error &&
    'statusCode' in error &&
    typeof error.statusCode === 'number' &&
    error.statusCode >= 400
      ? error.statusCode
      : 500;

  if (statusCode >= 500) {
    req.log.error(error);
  }

  return reply.code(statusCode).send({
    error:
      statusCode >= 500
        ? 'Internal Server Error'
        : error instanceof Error
          ? error.message
          : 'Request failed',
  });
});

  app.setNotFoundHandler((_req, reply) => {
    return reply.code(404).send({
      error: 'Not Found',
    });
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
