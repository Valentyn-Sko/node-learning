import { ConflictError, NotFoundError } from "./httpError.ts";
import type { SpawnFile, SpawnInput, Spawn, ListQuery } from "./types.ts";

export function addSpawn(
  data: SpawnFile,
  mapId: string,
  input: SpawnInput,
  now: string
): SpawnFile {
  const conflict = data.spawns.some(spawn =>
    spawn.mapId === mapId &&
    spawn.type === input.type &&
    Math.hypot(spawn.x - input.x, spawn.y - input.y) < 5
  );

  if (conflict) {
    throw new ConflictError('Рядом уже существует точка такого типа');
  }

  const newSpawn: Spawn = {
    ...input,
    id: data.nextId,
    mapId,
    createdAt: now,
  };

  return {
    nextId: data.nextId + 1,
    spawns: [...data.spawns, newSpawn],
  };
}

export function removeSpawn(
  data: SpawnFile,
  mapId: string,
  id: number
): SpawnFile {
  const exists = data.spawns.some(
    spawn => spawn.id === id && spawn.mapId === mapId
  );

  if (!exists) {
    throw new NotFoundError(`Точка с ID ${id} не найдена`);
  }

  return {
    ...data,
    spawns: data.spawns.filter(
      spawn => !(spawn.id === id && spawn.mapId === mapId)
    ),
  };
}


export function listSpawns(
  data: SpawnFile,
  mapId: string,
  query: ListQuery
): { items: Spawn[]; total: number } {
  const filtered = data.spawns.filter(spawn =>
    spawn.mapId === mapId &&
    (!query.type || spawn.type === query.type)
  );

  return {
    total: filtered.length,
    items: filtered.slice(query.offset, query.offset + query.limit),
  };
}
