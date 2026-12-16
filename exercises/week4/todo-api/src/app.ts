import Fastify from 'fastify';
import type { TodoState } from './todos.ts';
import {
  createTodo,
  findTodo,
  listTodos,
  removeTodo,
  updateTodo,
} from './todos.ts';
import {
  parseCreateTodo,
  parseDoneFilter,
  parseId,
  parsePatchTodo,
} from './validate.ts';

export interface BuildAppOptions {
  logger?: boolean;
}

export function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({ logger: options.logger ?? false });

  // Состояние принадлежит конкретному экземпляру приложения.
  let state: TodoState = { nextId: 1, items: [] };

  app.get<{ Querystring: { done?: string } }>('/todos', async (req) => {
    const done = parseDoneFilter(req.query.done);
    return { items: listTodos(state, done) };
  });

  app.get<{ Params: { id: string } }>('/todos/:id', async (req) => {
    const id = parseId(req.params.id);
    return findTodo(state, id);
  });

  app.post<{ Body: unknown }>('/todos', async (req, reply) => {
    const { title } = parseCreateTodo(req.body);
    state = createTodo(state, title, new Date().toISOString());

    const todo = state.items[state.items.length - 1]!;
    return reply
      .code(201)
      .header('location', `/todos/${todo.id}`)
      .send(todo);
  });

  app.patch<{ Params: { id: string }; Body: unknown }>(
    '/todos/:id',
    async (req) => {
      const id = parseId(req.params.id);
      const patch = parsePatchTodo(req.body);

      state = updateTodo(state, id, patch);
      return findTodo(state, id);
    },
  );

  app.delete<{ Params: { id: string } }>('/todos/:id', async (req, reply) => {
    const id = parseId(req.params.id);
    state = removeTodo(state, id);

    return reply.code(204).send();
  });

  return app;
}
