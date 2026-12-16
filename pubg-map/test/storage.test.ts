import { afterEach, beforeEach, describe, it } from "node:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { load, save, enqueueSave } from "../src/storage.ts";
import assert from "node:assert/strict";
import type { SpawnFile } from "../src/types.ts";

describe("load/save", () => {
    let tempDir: string;

    beforeEach(async () => {
        tempDir = await mkdtemp(path.join(os.tmpdir(), "spawns-"));
    });

    afterEach(async () => {
        await rm(tempDir, { recursive: true, force: true });
    });

    const createData = (): SpawnFile => ({
        nextId: 2,
        spawns: [
            {
                id: 1,
                mapId: "map-1",
                type: "vehicle",
                x: 100,
                y: 200,
                note: "Test spawn",
                createdAt: "2026-12-08T10:00:00.000Z"
            }
        ]
    });

    it("load несуществующего файла", async () => {
        const file = path.join(tempDir, "spawns.json");

        const result = await load(file);

        assert.deepEqual(result, { nextId: 1, spawns: [] });
    });

    it("save, затем load → получили те же данные (round-trip)", async () => {
        const file = path.join(tempDir, "spawns.json");
        const data = createData();

        await save(file, data);

        const result = await load(file);

        assert.deepEqual(result, data);
    });

    it("save в несуществующую вложенную папку", async () => {
        const file = path.join(tempDir, "a", "b", "spawns.json");
        const data = createData();

        await save(file, data);

        assert.deepEqual(await load(file), data);
    });

    it("файл с битым JSON → load отклоняется с сообщением «невалидный JSON»", async () => {
        const file = path.join(tempDir, "broken.json");

        await writeFile(file, "Некорректный JSON", "utf8");

        await assert.rejects(load(file), /невалидный JSON/);
    });

    it("файл с правильным JSON, но неверной структурой → «неверная структура»", async () => {
        const file = path.join(tempDir, "broken.json");
        const data = {
            nextId: 2,
            spawns: [{ id: 1, mapId: "map-1" }]
        };

        await writeFile(file, JSON.stringify(data), "utf8");

        await assert.rejects(load(file), /неверная структура/);
    });
});

describe("enqueueSave", () => {
    let tempDir: string;

    beforeEach(async () => {
        tempDir = await mkdtemp(path.join(os.tmpdir(), "spawns-"));
    });

    afterEach(async () => {
        await rm(tempDir, { recursive: true, force: true });
    });

    const createData = (id: number): SpawnFile => ({
        nextId: id + 1,
        spawns: [
            {
                id,
                mapId: "map-1",
                type: "vehicle",
                x: 100,
                y: 200,
                note: `Spawn ${id}`,
                createdAt: "2026-12-08T10:00:00.000Z"
            }
        ]
    });

    it("сохраняет записи последовательно", async () => {
        const file = path.join(tempDir, "spawns.json");

        const first = enqueueSave(file, createData(1));
        const second = enqueueSave(file, createData(2));
        const third = enqueueSave(file, createData(3));

        await Promise.all([first, second, third]);

        const result = await load(file);

        assert.deepEqual(result, createData(3));
    });

    it("после ошибки записи очередь продолжает работать", async () => {
        // Создаём файл вместо директории.
        // Попытка создать вложенную директорию внутри него завершится ошибкой.
        const blocker = path.join(tempDir, "blocker");
        await writeFile(blocker, "not a directory");

        const invalidFile = path.join(blocker, "spawns.json");
        const validFile = path.join(tempDir, "spawns.json");

        const failedSave = enqueueSave(invalidFile, createData(1));
        const successfulSave = enqueueSave(validFile, createData(2));

        await assert.rejects(failedSave);

        await successfulSave;

        const result = await load(validFile);

        assert.deepEqual(result, createData(2));
    });
});
