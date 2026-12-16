import { HttpError } from './httpError.ts';
import type { TodoPatch } from './todos.ts';

function badRequest(message: string): never {
  throw new HttpError(400, message);
}

export function parseId(raw: string): number {
  if (!/^[1-9]\d*$/.test(raw)) {
    return badRequest('Некорректный id');
  }

  const id = Number(raw);

  if (!Number.isSafeInteger(id)) {
    return badRequest('Некорректный id');
  }

  return id;
}

export function parseDoneFilter(raw?: string): boolean | undefined {
  if (raw === undefined) return undefined;
  if (raw === 'true') return true;
  if (raw === 'false') return false;

  return badRequest('Параметр done должен быть true или false');
}

function parseTitle(value: unknown): string {
  if (typeof value !== 'string') {
    return badRequest('Поле title должно быть строкой');
  }

  const title = value.trim();

  if (title.length < 1 || title.length > 200) {
    return badRequest('Длина title должна быть от 1 до 200 символов');
  }

  return title;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseCreateTodo(body: unknown): { title: string } {
  if (!isRecord(body)) {
    return badRequest('Тело запроса должно быть объектом');
  }

  return { title: parseTitle(body.title) };
}

export function parsePatchTodo(body: unknown): TodoPatch {
  if (!isRecord(body)) {
    return badRequest('Тело запроса должно быть объектом');
  }

  const patch: TodoPatch = {};

  if (Object.hasOwn(body, 'title')) {
    patch.title = parseTitle(body.title);
  }

  if (Object.hasOwn(body, 'done')) {
    if (typeof body.done !== 'boolean') {
      return badRequest('Поле done должно быть boolean');
    }

    patch.done = body.done;
  }

  if (Object.keys(patch).length === 0) {
    return badRequest('Укажите хотя бы одно поле: title или done');
  }

  return patch;
}
