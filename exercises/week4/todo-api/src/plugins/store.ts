import fp from 'fastify-plugin';
import type { TodoState } from '../todos.ts';

declare module 'fastify' {
  interface FastifyInstance {
    store: {
      get(): TodoState;
      set(next: TodoState): void;
    };
  }
}

export default fp(async (app) => {
  let state: TodoState = {
    nextId: 1,
    items: [],
  };

  app.decorate('store', {
    get: () => state,
    set(next: TodoState) {
      state = next;
    },
  });
}, { name: 'store' });
