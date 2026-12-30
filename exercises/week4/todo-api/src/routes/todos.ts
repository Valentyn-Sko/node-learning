import type { FastifyPluginAsync } from 'fastify';

import {
  createTodo,
  findTodo,
  listTodos,
  removeTodo,
  updateTodo,
} from '../todos.ts';

import {
  parseCreateTodo,
  parseDoneFilter,
  parseId,
  parsePatchTodo,
} from '../validate.ts';

const todoRoutes: FastifyPluginAsync = async (app) => {
  app.get<{ Querystring: { done?: string } }>('/', async (req) => {
    const done = parseDoneFilter(req.query.done);
    return { items: listTodos(app.store.get(), done) };
  });

  app.get<{ Params: { id: string } }>('/:id', async (req) => {
    const id = parseId(req.params.id);
    return findTodo(app.store.get(), id);
  });

  app.post<{ Body: unknown }>('/', async (req, reply) => {
    const { title } = parseCreateTodo(req.body);
    const next = createTodo(app.store.get(), title, new Date().toISOString());

    app.store.set(next);

    const todo = next.items[next.items.length - 1]!;

    return reply
      .code(201)
      .header('location', `/todos/${todo.id}`)
      .send(todo);
  });

  app.patch<{ Params: { id: string }; Body: unknown }>(
    '/:id',
    async (req) => {
      const id = parseId(req.params.id);
      const patch = parsePatchTodo(req.body);
      const next = updateTodo(app.store.get(), id, patch);

      app.store.set(next);
      return findTodo(next, id);
    },
  );

  app.delete<{ Params: { id: string } }>('/:id', async (req, reply) => {
    const id = parseId(req.params.id);
    app.store.set(removeTodo(app.store.get(), id));

    return reply.code(204).send();
  });
};

export default todoRoutes;
