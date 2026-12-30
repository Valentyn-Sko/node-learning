import fp from 'fastify-plugin';

export default fp(async (app) => {
  app.addHook('onResponse', async (req, reply) => {
    req.log.info({ ms: reply.elapsedTime }, 'done');
  });
}, { name: 'timing' });
