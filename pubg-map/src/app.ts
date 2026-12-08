import { createServer } from "node:http";
import { Router } from "./router.ts";
import { sendJson } from "./helpers/sendJson.helper.ts";
import { HttpError } from "./httpError.ts";
import { serveStatic } from "./static.ts";
import { registerMapRoutes } from "./routes/maps.ts";
import { registerSpawnRoutes } from "./routes/spawns.ts";
import { load } from "./storage.ts";
import type { SpawnFile } from "./types.ts";
import path from "node:path";



export function createApp(options: {
    publicDir: string;
    dataFile: string;
}) {
   const router = new Router();

    let data: SpawnFile | null = null;
    let loading: Promise<SpawnFile> | null = null;

    const store = {
        dataFile: options.dataFile,

        async getData(): Promise<SpawnFile> {
            if (data !== null) return data;

            if (!loading) {
                loading = load(options.dataFile);
            }

            try {
                data = await loading;
                return data;
            } finally {
                loading = null;
            }
        },

        setData(newData: SpawnFile) {
            data = newData;
        }
    };
    const dataFile = path.join(
        import.meta.dirname,
        "..",
        "data",
        "spawns.json"
    );

    router.get("/health", ({ res }) => {
        sendJson(res, 200, { status: "ok" });
    });

    registerMapRoutes(router);
    registerSpawnRoutes(router, store);

    return createServer(async (req, res) => {
        const started = performance.now();

        try {
            const url = new URL(req.url ?? "/", "http://localhost");

            const found = router.find(req.method ?? "GET", url.pathname);

            if (found && "handler" in found) {
                await found.handler({
                    req,
                    res,
                    params: found.params,
                    url
                });
            } else if (found) {
                res.setHeader("Allow", found.allowed.join(", "));
                throw new HttpError(405, "Метод не поддерживается");
            } else if (req.method === "GET" && !url.pathname.startsWith("/api/")) {
                await serveStatic(options.publicDir, url.pathname, res);
            } else {
                throw new HttpError(404, "Маршрут не найден");
            }
        } catch (error) {
            if (res.headersSent || res.destroyed) {
                res.destroy();
            } else if (error instanceof HttpError) {
                sendJson(res, error.statusCode, { error: error.message });
            } else {
                console.error(error);
                sendJson(res, 500, { error: "Внутренняя ошибка сервера" });
            }
        } finally {
            console.log(
                `${req.method} ${req.url} → ${res.statusCode} (${(performance.now() - started).toFixed(1)} ms)`
            );
        }
    });
}
