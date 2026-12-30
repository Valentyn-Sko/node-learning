
import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { FastifyInstance } from 'fastify';

import { buildApp } from '../src/app.ts';

describe('TODO API', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    app = await buildApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /todos returns an empty list initially', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/todos',
    });

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json(), {
      items: [],
    });
  });

  it('POST /todos creates a todo', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/todos',
      payload: {
        title: 'Learn Fastify',
      },
    });

    assert.equal(response.statusCode, 201);
    assert.equal(response.headers.location, '/todos/1');
    assert.equal(response.json().title, 'Learn Fastify');
    assert.equal(response.json().done, false);
  });

  it('GET /todos/:id returns a todo', async () => {
    await app.inject({
      method: 'POST',
      url: '/todos',
      payload: {
        title: 'Read docs',
      },
    });

    const response = await app.inject({
      method: 'GET',
      url: '/todos/1',
    });

    assert.equal(response.statusCode, 200);
    assert.equal(response.json().title, 'Read docs');
  });

  it('GET /todos/:id returns 404 for missing todo', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/todos/99',
    });

    assert.equal(response.statusCode, 404);
  });

  it('PATCH /todos/:id updates a todo', async () => {
    await app.inject({
      method: 'POST',
      url: '/todos',
      payload: {
        title: 'Old title',
      },
    });

    const response = await app.inject({
      method: 'PATCH',
      url: '/todos/1',
      payload: {
        title: 'New title',
        done: true,
      },
    });

    assert.equal(response.statusCode, 200);
    assert.equal(response.json().title, 'New title');
    assert.equal(response.json().done, true);
  });

  it('DELETE /todos/:id deletes a todo', async () => {
    await app.inject({
      method: 'POST',
      url: '/todos',
      payload: {
        title: 'Remove me',
      },
    });

    const response = await app.inject({
      method: 'DELETE',
      url: '/todos/1',
    });

    assert.equal(response.statusCode, 204);

    const list = await app.inject({
      method: 'GET',
      url: '/todos',
    });

    assert.deepEqual(list.json(), {
      items: [],
    });
  });

  it('GET /todos?done filters todos', async () => {
    await app.inject({
      method: 'POST',
      url: '/todos',
      payload: { title: 'One' },
    });

    await app.inject({
      method: 'POST',
      url: '/todos',
      payload: { title: 'Two' },
    });

    await app.inject({
      method: 'PATCH',
      url: '/todos/2',
      payload: { done: true },
    });

    const response = await app.inject({
      method: 'GET',
      url: '/todos?done=true',
    });

    assert.equal(response.statusCode, 200);
    assert.equal(response.json().items.length, 1);
    assert.equal(response.json().items[0].title, 'Two');
  });

  it('POST /todos rejects invalid title', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/todos',
      payload: {
        title: '   ',
      },
    });

    assert.equal(response.statusCode, 400);
  });

  it('GET /todos works without API key', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/todos',
    });

    assert.equal(response.statusCode, 200);
  });

  it('DELETE /admin/todos without key returns 401', async () => {
    const response = await app.inject({
      method: 'DELETE',
      url: '/admin/todos',
    });

    assert.equal(response.statusCode, 401);
  });

  it('DELETE /admin/todos with wrong key returns 401', async () => {
    const response = await app.inject({
      method: 'DELETE',
      url: '/admin/todos',
      headers: {
        'x-api-key': 'wrong-key',
      },
    });

    assert.equal(response.statusCode, 401);
  });

  it('DELETE /admin/todos with correct key clears all todos', async () => {
    await app.inject({
      method: 'POST',
      url: '/todos',
      payload: { title: 'First' },
    });

    await app.inject({
      method: 'POST',
      url: '/todos',
      payload: { title: 'Second' },
    });

    const deleted = await app.inject({
      method: 'DELETE',
      url: '/admin/todos',
      headers: {
        'x-api-key': 'dev-key',
      },
    });

    assert.equal(deleted.statusCode, 204);

    const list = await app.inject({
      method: 'GET',
      url: '/todos',
    });

    assert.deepEqual(list.json(), {
      items: [],
    });
  });

  // Упражнение 4.3

  it('does not expose internal error message', async () => {
    app.get('/test-error', async () => {
      throw new Error('секрет');
    });

    const response = await app.inject({
      method: 'GET',
      url: '/test-error',
    });

    assert.equal(response.statusCode, 500);

    assert.deepEqual(response.json(), {
      error: 'Internal Server Error',
    });

    assert.equal(response.body.includes('секрет'), false);
  });

  it('coerces number 42 to string "42"', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/todos',
      payload: {
        title: 42,
      },
    });

    assert.equal(response.statusCode, 201);
    assert.equal(response.json().title, '42');
  });

  it('removes additional properties from body', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/todos',
      payload: {
        title: 'Test',
        secret: 'unexpected',
        admin: true,
      },
    });

    assert.equal(response.statusCode, 201);

    const todo = response.json();

    assert.equal(todo.title, 'Test');
    assert.equal(Object.hasOwn(todo, 'secret'), false);
    assert.equal(Object.hasOwn(todo, 'admin'), false);
  });

  it('returns 404 instead of 405 for unsupported method', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/todos',
    });

    assert.equal(response.statusCode, 404);

    assert.deepEqual(response.json(), {
      error: 'Not Found',
    });
  });

  it('disabling coerceTypes breaks query validation', async () => {
    const strictApp = await buildApp({
      coerceTypes: false,
    });

    try {
      const response = await strictApp.inject({
        method: 'GET',
        url: '/todos?done=true',
      });

      assert.equal(response.statusCode, 400);
    } finally {
      await strictApp.close();
    }
  });
});
