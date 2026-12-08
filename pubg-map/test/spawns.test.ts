import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  addSpawn,
  removeSpawn,
  listSpawns,
} from '../src/spawns.js';

import {
  ConflictError,
  NotFoundError,
} from '../src/httpError.js';

import type {
  Spawn,
  SpawnFile,
  SpawnInput,
} from '../src/types.js';

function createSpawn(overrides: Partial<Spawn> = {}): Spawn {
  return {
    id: 1,
    mapId: 'map-1',
    type: 'vehicle',
    x: 100,
    y: 100,
    note: 'Test spawn',
    createdAt: '2026-12-08T10:00:00.000Z',
    ...overrides,
  };
}

function createSpawnFile(spawns: Spawn[] = []): SpawnFile {
  return {
    nextId: spawns.length + 1,
    spawns,
  };
}

const input: SpawnInput = {
  type: 'vehicle',
  x: 200,
  y: 200,
  note: 'New spawn',
};

const now = '2026-12-08T12:00:00.000Z';

describe('addSpawn', () => {
  it('should add a new spawn', () => {
    const data = createSpawnFile();

    const result = addSpawn(data, 'map-1', input, now);

    assert.equal(result.spawns.length, 1);
    assert.deepEqual(result.spawns[0], {
      ...input,
      id: 1,
      mapId: 'map-1',
      createdAt: now,
    });
  });

  it('should increment nextId', () => {
    const data = createSpawnFile([
      createSpawn({ id: 1 }),
      createSpawn({ id: 2, x: 300 }),
    ]);

    const result = addSpawn(data, 'map-1', input, now);

      assert.equal(result.nextId, 4);
      assert.ok(result.spawns[2]);

    assert.equal(result.spawns[2].id, 3);
  });

  it('should throw ConflictError when same type spawn is closer than 5 meters', () => {
    const data = createSpawnFile([
      createSpawn({ x: 100, y: 100 }),
    ]);

    const nearbyInput: SpawnInput = {
      ...input,
      x: 103,
      y: 100,
    };

    assert.throws(
      () => addSpawn(data, 'map-1', nearbyInput, now),
      ConflictError
    );
  });

  it('should allow spawn when distance is exactly 5 meters', () => {
    const data = createSpawnFile([
      createSpawn({ x: 100, y: 100 }),
    ]);

    const boundaryInput: SpawnInput = {
      ...input,
      x: 105,
      y: 100,
    };

    const result = addSpawn(data, 'map-1', boundaryInput, now);

    assert.equal(result.spawns.length, 2);
  });

  it('should allow spawn when distance is greater than 5 meters', () => {
    const data = createSpawnFile([
      createSpawn({ x: 100, y: 100 }),
    ]);

    const farInput: SpawnInput = {
      ...input,
      x: 106,
      y: 100,
    };

    const result = addSpawn(data, 'map-1', farInput, now);

    assert.equal(result.spawns.length, 2);
  });

  it('should allow spawn of a different type nearby', () => {
    const data = createSpawnFile([
      createSpawn({ type: 'vehicle', x: 100, y: 100 }),
    ]);

    const differentType: SpawnInput = {
      ...input,
      type: 'boat',
      x: 101,
      y: 100,
    };

    const result = addSpawn(data, 'map-1', differentType, now);

    assert.equal(result.spawns.length, 2);
  });

  it('should allow spawn on another map nearby', () => {
    const data = createSpawnFile([
      createSpawn({ mapId: 'map-1', x: 100, y: 100 }),
    ]);

    const result = addSpawn(data, 'map-2', {
      ...input,
      x: 101,
      y: 100,
    }, now);

      assert.equal(result.spawns.length, 2);
      assert.ok(result.spawns[1]);

    assert.equal(result.spawns[1].mapId, 'map-2');
  });

  it('should not mutate original data', () => {
    const data = createSpawnFile([
      createSpawn(),
    ]);

    const original = structuredClone(data);

    addSpawn(data, 'map-1', input, now);

    assert.deepEqual(data, original);
  });

  it('should not increment nextId when conflict occurs', () => {
    const data = createSpawnFile([
      createSpawn({ x: 100, y: 100 }),
    ]);

    const originalNextId = data.nextId;

    assert.throws(
      () => addSpawn(data, 'map-1', {
        ...input,
        x: 101,
        y: 100,
      }, now),
      ConflictError
    );

    assert.equal(data.nextId, originalNextId);
  });
});

describe('removeSpawn', () => {
  it('should remove existing spawn', () => {
    const data = createSpawnFile([
      createSpawn({ id: 1 }),
      createSpawn({ id: 2, x: 200 }),
    ]);

    const result = removeSpawn(data, 'map-1', 1);

      assert.equal(result.spawns.length, 1);
      assert.ok(result.spawns[0]);

    assert.equal(result.spawns[0].id, 2);
  });

  it('should throw NotFoundError when spawn does not exist', () => {
    const data = createSpawnFile([
      createSpawn({ id: 1 }),
    ]);

    assert.throws(
      () => removeSpawn(data, 'map-1', 999),
      NotFoundError
    );
  });

  it('should throw NotFoundError when spawn belongs to another map', () => {
    const data = createSpawnFile([
      createSpawn({ id: 1, mapId: 'map-2' }),
    ]);

    assert.throws(
      () => removeSpawn(data, 'map-1', 1),
      NotFoundError
    );
  });

  it('should not change nextId', () => {
    const data = createSpawnFile([
      createSpawn({ id: 1 }),
      createSpawn({ id: 2, x: 200 }),
    ]);

    const originalNextId = data.nextId;

    const result = removeSpawn(data, 'map-1', 1);

    assert.equal(result.nextId, originalNextId);
  });

  it('should not mutate original data', () => {
    const data = createSpawnFile([
      createSpawn({ id: 1 }),
      createSpawn({ id: 2, x: 200 }),
    ]);

    const original = structuredClone(data);

    removeSpawn(data, 'map-1', 1);

    assert.deepEqual(data, original);
  });

  it('should preserve other maps spawns', () => {
    const data = createSpawnFile([
      createSpawn({ id: 1, mapId: 'map-1' }),
      createSpawn({ id: 2, mapId: 'map-2', x: 200 }),
    ]);

    const result = removeSpawn(data, 'map-1', 1);

      assert.equal(result.spawns.length, 1);
      assert.ok(result.spawns[0]);

    assert.equal(result.spawns[0].mapId, 'map-2');
  });
});

describe('listSpawns', () => {
  const spawns = [
    createSpawn({ id: 1, type: 'vehicle', x: 100 }),
    createSpawn({ id: 2, type: 'boat', x: 200 }),
    createSpawn({ id: 3, type: 'vehicle', x: 300 }),
    createSpawn({ id: 4, type: 'glider', x: 400 }),
    createSpawn({ id: 5, type: 'vehicle', mapId: 'map-2' }),
  ];

  it('should return spawns only from requested map', () => {
    const data = createSpawnFile(spawns);

    const result = listSpawns(data, 'map-1', {
      limit: 50,
      offset: 0,
    });

    assert.equal(result.total, 4);
    assert.equal(result.items.length, 4);

    assert.ok(result.items.every(
      spawn => spawn.mapId === 'map-1'
    ));
  });

  it('should filter spawns by type', () => {
    const data = createSpawnFile(spawns);

    const result = listSpawns(data, 'map-1', {
      type: 'vehicle',
      limit: 50,
      offset: 0,
    });

    assert.equal(result.total, 2);

    assert.ok(result.items.every(
      spawn => spawn.type === 'vehicle'
    ));
  });

  it('should return all types when type is not provided', () => {
    const data = createSpawnFile(spawns);

    const result = listSpawns(data, 'map-1', {
      limit: 50,
      offset: 0,
    });

    assert.equal(result.total, 4);
  });

  it('should apply limit and offset', () => {
    const data = createSpawnFile(spawns);

    const result = listSpawns(data, 'map-1', {
      limit: 2,
      offset: 1,
    });

    assert.equal(result.items.length, 2);
    assert.deepEqual(
      result.items.map(spawn => spawn.id),
      [2, 3]
    );
  });

  it('should calculate total before pagination', () => {
    const data = createSpawnFile(spawns);

    const result = listSpawns(data, 'map-1', {
      type: 'vehicle',
      limit: 1,
      offset: 0,
    });

    assert.equal(result.total, 2);
    assert.equal(result.items.length, 1);
  });

  it('should return empty array when no spawns exist', () => {
    const data = createSpawnFile();

    const result = listSpawns(data, 'map-1', {
      limit: 50,
      offset: 0,
    });

    assert.deepEqual(result, {
      items: [],
      total: 0,
    });
  });

  it('should return empty array when offset exceeds total', () => {
    const data = createSpawnFile([
      createSpawn({ id: 1 }),
      createSpawn({ id: 2, x: 200 }),
    ]);

    const result = listSpawns(data, 'map-1', {
      limit: 10,
      offset: 10,
    });

    assert.equal(result.total, 2);
    assert.deepEqual(result.items, []);
  });

  it('should not mutate original data', () => {
    const data = createSpawnFile(spawns);

    const original = structuredClone(data);

    listSpawns(data, 'map-1', {
      limit: 2,
      offset: 0,
    });

    assert.deepEqual(data, original);
  });
});