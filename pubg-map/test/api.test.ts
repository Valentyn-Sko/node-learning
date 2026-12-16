import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApp } from '../src/app.ts';

describe('API', () => {
    let server: Server;
    let baseUrl: string;
    let dir: string;

    const mapId = 'erangel';

    before(async () => {
        dir = await mkdtemp(path.join(tmpdir(), 'pubg-api-'));

        server = createApp({
            publicDir: path.join(import.meta.dirname, '..', 'public'),
            dataFile: path.join(dir, 'spawns.json'),
        });

        await new Promise<void>(resolve => server.listen(0, resolve));

        const { port } = server.address() as AddressInfo;
        baseUrl = `http://localhost:${port}`;
    });

    after(async () => {
        await new Promise<void>(resolve => server.close(() => resolve()));
        await rm(dir, { recursive: true, force: true });
    });

    it('GET /health → 200', async () => {
        const res = await fetch(`${baseUrl}/health`);

        assert.equal(res.status, 200);
        assert.deepEqual(await res.json(), { status: 'ok' });
    });

    it('GET неизвестной карты → 404', async () => {
        const res = await fetch(`${baseUrl}/api/maps/unknown-map/spawns`);

        assert.equal(res.status, 404);
    });

    it('полный жизненный цикл спавна', async () => {
        const endpoint = `${baseUrl}/api/maps/${mapId}/spawns`;

        // 1. Получаем пустой список
        const listRes = await fetch(endpoint);

        assert.equal(listRes.status, 200);

        const list = await listRes.json();

        assert.deepEqual(list, {
            items: [],
            total: 0,
        });

        // 2. Создаём спавн
        const createRes = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                type: 'vehicle',
                x: 100,
                y: 100,
                note: 'Test spawn',
            }),
        });

        assert.equal(createRes.status, 201);

        const { spawn } = await createRes.json();

        assert.equal(spawn.mapId, mapId);
        assert.equal(spawn.type, 'vehicle');
        assert.equal(spawn.x, 100);
        assert.equal(spawn.y, 100);
        assert.equal(spawn.note, 'Test spawn');

        assert.equal(
            createRes.headers.get('location'),
            `/api/maps/${mapId}/spawns/${spawn.id}`
        );

        // 3. Создаём дубликат → 409
        const duplicateRes = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                type: 'vehicle',
                x: 100,
                y: 100,
                note: 'Duplicate',
            }),
        });

        assert.equal(duplicateRes.status, 409);

        // 4. Удаляем спавн → 204
        const deleteRes = await fetch(
            `${endpoint}/${spawn.id}`,
            { method: 'DELETE' }
        );

        assert.equal(deleteRes.status, 204);

        // 5. Проверяем, что спавн действительно удалён
        const finalRes = await fetch(endpoint);

        assert.equal(finalRes.status, 200);

        const finalList = await finalRes.json();

        assert.deepEqual(finalList, {
            items: [],
            total: 0,
        });
    });
});