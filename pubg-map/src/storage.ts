import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import path from 'node:path';
import type { Spawn, SpawnFile, SpawnType } from './types.ts';
import { isSpawnType } from './validate.ts';



export async function load(file: string): Promise<SpawnFile> {
    let text: string;

    try {
        text = await readFile(file, "utf8");
    } catch (error) {
        if (error instanceof Error && "code" in error && error.code === "ENOENT") {
        return { nextId: 1, spawns: [] };
        } else {
            throw error;
        }
    }

    let data: unknown;
    try {
        data = JSON.parse(text);
    } catch {
        throw new Error(`Файл спавна повреждён (невалидный JSON): ${file}`);
    }

    if (!isSpawnFile(data)) {
        throw new Error(`Файл спавна повреждён (неверная структура): ${file}`);
    }

    return data;
} 

export async function save(file: string, data: SpawnFile): Promise<void> {
    await mkdir(path.dirname(file), { recursive: true });
    const json = JSON.stringify(data ?? { nextId: 1, spawns: [] }, null, 2);
    const tmp = `${file}.tmp`;
    await writeFile(tmp, json, 'utf8');
    await rename(tmp, file); 
}

let pending: Promise<void> = Promise.resolve();

export function enqueueSave(file: string, data: SpawnFile): Promise<void> {
    const result = pending.then(() => save(file, data));

    pending = result.catch(() => {});

    return result;
}

function isSpawn(x: unknown): x is Spawn {
  return (
    typeof x === 'object' && x !== null &&
    'id' in x && typeof x.id === 'number' &&
    'mapId' in x && typeof x.mapId === 'string' &&
    'type' in x && isSpawnType(x.type as SpawnType) &&
    'x' in x && typeof x.x === 'number' &&
    'y' in x && typeof x.y === 'number' &&
    'note' in x && typeof x.note === 'string' &&
    'createdAt' in x && typeof x.createdAt === 'string'
  );
}

function isSpawnFile(x: unknown): x is SpawnFile {
  return (
    typeof x === 'object' && x !== null &&
    'nextId' in x &&
    typeof x.nextId === 'number' &&
    Number.isInteger(x.nextId) &&
    x.nextId > 0 &&
    'spawns' in x &&
    Array.isArray(x.spawns) &&
    x.spawns.every(isSpawn)
  );
}
