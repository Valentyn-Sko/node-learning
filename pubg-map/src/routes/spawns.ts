import { readJsonBody } from "../helpers/readJson.helper.ts";
import { sendJson } from "../helpers/sendJson.helper.ts";
import { HttpError } from "../httpError.ts";
import { findMap } from "../maps.ts";
import { Router } from "../router.ts";
import { listSpawns, addSpawn, removeSpawn } from "../spawns.ts";
import { enqueueSave } from "../storage.ts";
import type { SpawnStore } from "../types.ts";
import { parseListQuery, parseSpawnInput } from "../validate.ts";


export function registerSpawnRoutes(router: Router, store: SpawnStore) {

    // GET /api/maps/:mapId/spawns
    router.get("/api/maps/:mapId/spawns", async ({ params, url, res }) => {
        const mapId = params.mapId;

        if (!mapId) {
            throw new HttpError(400, "Не указан ID карты");
        }

        const map = findMap(mapId);

        if (!map) {
            throw new HttpError(404, "Карта не найдена");
        }

        const query = parseListQuery(url);
        const data = await store.getData();

        const result = listSpawns(data, map.id, query);

        sendJson(res, 200, result);
    });

    // POST /api/maps/:mapId/spawns
    router.post("/api/maps/:mapId/spawns", async ({ params, req, res }) => {
        const mapId = params.mapId;

        if (!mapId) {
            throw new HttpError(400, "Не указан ID карты");
        }

        const map = findMap(mapId);

        if (!map) {
            throw new HttpError(404, "Карта не найдена");
        }

        const body = await readJsonBody(req);
        const input = parseSpawnInput(body, map);

        const data = await store.getData();

        const updated = addSpawn(
            data,
            map.id,
            input,
            new Date().toISOString()
        );

        store.setData(updated);

        const spawn = updated.spawns.find(
            item => item.id === data.nextId
        );

        if (!spawn) {
            throw new Error("Не удалось создать спавн");
        }

        await enqueueSave(store.dataFile, updated);

        res.setHeader(
            "Location",
            `/api/maps/${map.id}/spawns/${spawn.id}`
        );

        sendJson(res, 201, { spawn });
    });

    // DELETE /api/maps/:mapId/spawns/:id
    router.delete("/api/maps/:mapId/spawns/:id", async ({ params, res }) => {
         const mapId = params.mapId;

        if (!mapId) {
            throw new HttpError(400, "Не указан ID карты");
        }

        const map = findMap(mapId);

        if (!map) {
            throw new HttpError(404, "Карта не найдена");
        }

        const id = Number(params.id);

        if (!Number.isInteger(id) || id <= 0) {
            throw new HttpError(400, "Некорректный ID спавна");
        }

        const data = await store.getData();

        const updated = removeSpawn(data, map.id, id);

        store.setData(updated);

        await enqueueSave(store.dataFile, updated);

        res.statusCode = 204;
        res.end();
    });
}