import { HttpError } from "./httpError.ts";
import type { GameMap, ListQuery, SpawnInput, SpawnType } from "./types.ts";

const SPAWN_TYPES: SpawnType[] = [
  "vehicle",
  "boat",
  "glider",
  "secret-room",
] as const;

export type SpawnTypes = (typeof SPAWN_TYPES)[number];

export function isSpawnType(value: string): value is SpawnTypes {
  return SPAWN_TYPES.some((filter) => filter === value);
}

export function parseListQuery(url: URL): ListQuery {
  const params = url.searchParams;

  const rawType = params.get("type");

  if (rawType !== null && !isSpawnType(rawType)) {
    throw new HttpError(
      400,
      `Некорректный type: "${rawType}". Допустимые значения: ${SPAWN_TYPES.join(", ")}`,
    );
  }

  const rawLimit = params.get("limit");
  const rawOffset = params.get("offset");

  const limit = rawLimit === null ? 50 : Number(rawLimit);

  if (!Number.isInteger(limit) || limit < 1 || limit > 200) {
    throw new HttpError(
      400,
      "Параметр limit должен быть целым числом от 1 до 200",
    );
  }

  const offset = rawOffset === null ? 0 : Number(rawOffset);

  if (!Number.isInteger(offset) || offset < 0) {
    throw new HttpError(
      400,
      "Параметр offset должен быть целым неотрицательным числом",
    );
  }

  return {
    ...(rawType !== null ? { type: rawType } : {}),
    limit,
    offset,
  };
}

export function parseSpawnInput(body: unknown, map: GameMap): SpawnInput {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new HttpError(400, "Тело запроса должно быть объектом");
  }

  const data = body as Record<string, unknown>;

  if (typeof data.type !== "string" || !isSpawnType(data.type)) {
    throw new HttpError(400, "Некорректный type");
  }

  function validateCoordinate(value: unknown, name: string): number {
    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      value < 0 ||
      value > map.sizeMeters
    ) {
      throw new HttpError(
        400,
        `Координата ${name} должна быть числом от 0 до ${map.sizeMeters}`,
      );
    }

    return value;
  }

  const x = validateCoordinate(data.x, "x");
  const y = validateCoordinate(data.y, "y");

  let note: string | undefined;

  if (data.note !== undefined) {
    if (typeof data.note !== "string") {
      throw new HttpError(400, "Поле note должно быть строкой");
    }

    note = data.note.trim();

    if (note.length > 200) {
      throw new HttpError(400, "Поле note не должно превышать 200 символов");
    }
  }

  return {
    type: data.type,
    x,
    y,
    note: note ?? "",
  };
}


export function getEnvNumber(envName: string, fallback: number): number {
  const raw = process.env[envName]?.trim();
  if (!raw) {
    return fallback;
  }
  const num = Number(raw);
  if (!Number.isInteger(num) || Number.isNaN(num)) {
    throw new Error(`Переменная ${ envName } должна быть числом, получено: ${ raw} `);
  }
  return num;
}

export function getEnvString(
    name: string,
    defaultValue: string
): string {
    const value = process.env[name]?.trim();
    return value || defaultValue;
}