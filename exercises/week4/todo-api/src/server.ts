import { buildApp } from './app.ts';

const app = await buildApp({ logger: true, apiKey: process.env.API_KEY });

try {
  await app.listen({
    port: Number(process.env.PORT ?? 3000),
    host: '127.0.0.1',
  });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
