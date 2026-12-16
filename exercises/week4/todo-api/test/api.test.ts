import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/app.ts';

test('POST /todos создаёт задачу и возвращает Location', async () => {
  const app = buildApp();

  try {
    const res = await app.inject({
      method: 'POST',
      url: '/todos',
      payload: { title: '  Купить хлеб ' },
    });

    assert.equal(res.statusCode, 201);
    assert.equal(res.json().title, 'Купить хлеб');
    assert.equal(res.json().done, false);
    assert.equal(res.headers.location, `/todos/${res.json().id}`);
  } finally {
    await app.close();
  }
});

test('POST /todos отклоняет пустой title', async () => {
  const app = buildApp();

  try {
    const res = await app.inject({
      method: 'POST',
      url: '/todos',
      payload: { title: '   ' },
    });

    assert.equal(res.statusCode, 400);
  } finally {
    await app.close();
  }
});

test('GET /todos/:id различает некорректный и отсутствующий id', async () => {
  const app = buildApp();

  try {
    const invalid = await app.inject({ method: 'GET', url: '/todos/abc' });
    const missing = await app.inject({ method: 'GET', url: '/todos/999' });

    assert.equal(invalid.statusCode, 400);
    assert.equal(missing.statusCode, 404);
  } finally {
    await app.close();
  }
});

test('PATCH меняет done, не затрагивая title', async () => {
  const app = buildApp();

  try {
    await app.inject({
      method: 'POST',
      url: '/todos',
      payload: { title: 'Купить хлеб' },
    });

    const res = await app.inject({
      method: 'PATCH',
      url: '/todos/1',
      payload: { done: true },
    });

    assert.equal(res.statusCode, 200);
    assert.equal(res.json().done, true);
    assert.equal(res.json().title, 'Купить хлеб');
  } finally {
    await app.close();
  }
});

test('PATCH отклоняет пустое тело', async () => {
  const app = buildApp();

  try {
    const res = await app.inject({
      method: 'PATCH',
      url: '/todos/1',
      payload: {},
    });

    assert.equal(res.statusCode, 400);
  } finally {
    await app.close();
  }
});

test('DELETE возвращает 204 с пустым телом, повторное удаление — 404', async () => {
  const app = buildApp();

  try {
    await app.inject({
      method: 'POST',
      url: '/todos',
      payload: { title: 'Удалить меня' },
    });

    const deleted = await app.inject({ method: 'DELETE', url: '/todos/1' });
    const deletedAgain = await app.inject({
      method: 'DELETE',
      url: '/todos/1',
    });

    assert.equal(deleted.statusCode, 204);
    assert.equal(deleted.body, '');
    assert.equal(deletedAgain.statusCode, 404);
  } finally {
    await app.close();
  }
});

test('GET /todos?done=true возвращает только выполненные задачи', async () => {
  const app = buildApp();

  try {
    await app.inject({
      method: 'POST',
      url: '/todos',
      payload: { title: 'Первая' },
    });
    await app.inject({
      method: 'POST',
      url: '/todos',
      payload: { title: 'Вторая' },
    });
    await app.inject({
      method: 'PATCH',
      url: '/todos/2',
      payload: { done: true },
    });

    const res = await app.inject({ method: 'GET', url: '/todos?done=true' });

    assert.equal(res.statusCode, 200);
    assert.equal(res.json().items.length, 1);
    assert.equal(res.json().items[0].title, 'Вторая');
    assert.equal(res.json().items[0].done, true);
  } finally {
    await app.close();
  }
});

test('GET /todos отклоняет неизвестное значение done', async () => {
  const app = buildApp();

  try {
    const res = await app.inject({ method: 'GET', url: '/todos?done=maybe' });
    assert.equal(res.statusCode, 400);
  } finally {
    await app.close();
  }
});
