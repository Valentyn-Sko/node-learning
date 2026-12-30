import type { FastifyPluginAsync } from "fastify";

import {
  createTodo,
  findTodo,
  listTodos,
  removeTodo,
  updateTodo,
} from "../todos.ts";

import { parseCreateTodo, parsePatchTodo } from "../validate.ts";

import {
  todoSchema,
  todoListSchema,
  todoIdParamsSchema,
  todoQuerySchema,
  createTodoBodySchema,
  patchTodoBodySchema,
} from "../schemas.ts";

const todoRoutes: FastifyPluginAsync = async (app) => {
  // GET /todos
  app.get<{
    Querystring: {
      done?: boolean;
      limit?: number;
      offset?: number;
    };
  }>(
    "/",
    {
      schema: {
        querystring: todoQuerySchema,
        response: {
          200: todoListSchema,
        },
      },
    },
    async (req) => {
      const { done, limit = 50, offset = 0 } = req.query;

      const items = listTodos(app.store.get(), done);

      return {
        items: items.slice(offset, offset + limit),
      };
    },
  );

  // GET /todos/:id
  app.get<{
    Params: { id: number };
  }>(
    "/:id",
    {
      schema: {
        params: todoIdParamsSchema,
        response: {
          200: todoSchema,
        },
      },
    },
    async (req) => {
      return findTodo(app.store.get(), req.params.id);
    },
  );

  // POST /todos
  app.post<{
    Body: { title: string };
  }>(
    "/",
    {
      schema: {
        body: createTodoBodySchema,
        response: {
          201: todoSchema,
        },
      },
    },
    async (req, reply) => {
      const { title } = parseCreateTodo(req.body);

      const next = createTodo(app.store.get(), title, new Date().toISOString());

      app.store.set(next);

      const todo = next.items[next.items.length - 1]!;

      return reply.code(201).header("location", `/todos/${todo.id}`).send(todo);
    },
  );

  // PATCH /todos/:id
  app.patch<{
    Params: { id: number };
    Body: {
      title?: string;
      done?: boolean;
    };
  }>(
    "/:id",
    {
      schema: {
        params: todoIdParamsSchema,
        body: patchTodoBodySchema,
        response: {
          200: todoSchema,
        },
      },
    },
    async (req) => {
      const id = req.params.id;
      const patch = parsePatchTodo(req.body);

      const next = updateTodo(app.store.get(), id, patch);

      app.store.set(next);

      return findTodo(next, id);
    },
  );

  // DELETE /todos/:id
  app.delete<{
    Params: { id: number };
  }>(
    "/:id",
    {
      schema: {
        params: todoIdParamsSchema,
      },
    },
    async (req, reply) => {
      app.store.set(removeTodo(app.store.get(), req.params.id));

      return reply.code(204).send();
    },
  );
};

export default todoRoutes;
