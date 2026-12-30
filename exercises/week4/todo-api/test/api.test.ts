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
    const response = await app.inject({ method: 'GET', url: '/todos' });

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json(), { items: [] });
  });

  it('POST /todos creates a todo and returns 201 with Location', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/todos',
      payload: { title: '  Learn Fastify  ' },
    });

    assert.equal(response.statusCode, 201);
    assert.equal(response.headers.location, '/todos/1');
    assert.equal(response.json().title, 'Learn Fastify');
    assert.equal(response.json().done, false);
  });

  it('GET /todos/:id returns a created todo', async () => {
    await app.inject({
      method: 'POST',
      url: '/todos',
      payload: { title: 'Read docs' },
    });

    const response = await app.inject({ method: 'GET', url: '/todos/1' });

    assert.equal(response.statusCode, 200);
    assert.equal(response.json().title, 'Read docs');
  });

  it('GET /todos/:id returns 404 for a missing todo', async () => {
    const response = await app.inject({ method: 'GET', url: '/todos/99' });

    assert.equal(response.statusCode, 404);
  });

  it('PATCH /todos/:id updates a todo', async () => {
    await app.inject({
      method: 'POST',
      url: '/todos',
      payload: { title: 'Old title' },
    });

    const response = await app.inject({
      method: 'PATCH',
      url: '/todos/1',
      payload: { title: 'New title', done: true },
    });

    assert.equal(response.statusCode, 200);
    assert.deepEqual(
      { title: response.json().title, done: response.json().done },
      { title: 'New title', done: true },
    );
  });

  it('DELETE /todos/:id deletes one todo with 204', async () => {
    await app.inject({
      method: 'POST',
      url: '/todos',
      payload: { title: 'Remove me' },
    });

    const response = await app.inject({
      method: 'DELETE',
      url: '/todos/1',
    });

    assert.equal(response.statusCode, 204);

    const list = await app.inject({ method: 'GET', url: '/todos' });
    assert.deepEqual(list.json(), { items: [] });
  });

  it('GET /todos?done filters by completion status', async () => {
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

  it('POST /todos rejects an invalid title with 400', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/todos',
      payload: { title: '   ' },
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
      headers: { 'x-api-key': 'wrong-key' },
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
      headers: { 'x-api-key': 'dev-key' },
    });

    assert.equal(deleted.statusCode, 204);

    const list = await app.inject({
      method: 'GET',
      url: '/todos',
    });

    assert.equal(list.statusCode, 200);
    assert.deepEqual(list.json(), { items: [] });
  });
});
