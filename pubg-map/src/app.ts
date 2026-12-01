import { createServer } from "node:http";
import { Router } from "./router.ts";
import { readJsonBody } from "./helpers/readJson.helper.ts";
import { sendJson } from "./helpers/sendJson.helper.ts";
import { HttpError } from "./httpError.ts";
import { serveStatic } from "./static.ts";

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function createApp(options: { publicDir: string }) {
  const router = new Router();

  router.get("/api/health", ({ res }) => {
    sendJson(res, 200, []);
  });

  return createServer(async (req, res) => {
    const started = performance.now();
    try {
      const url = new URL(req.url ?? "/", "http://localhost");

      const found = router.find(req.method ?? "GET", url.pathname);
      if (found && "handler" in found) {
        await found.handler({ req, res, params: found.params, url });
      } else if (found) {
        res.setHeader("Allow", found.allowed.join(", "));
        throw new HttpError(405, "Метод не поддерживается");
      } else if (req.method === "GET" && !url.pathname.startsWith("/api/")) {
        await serveStatic(options.publicDir, url.pathname, res); // не API → ищем файл
      } else {
        throw new HttpError(404, "Маршрут не найден");
      }
    } catch (error) {
      if (error instanceof HttpError) {
        sendJson(res, error.statusCode, { error: error.message });
      } else {
        console.error(error);
        sendJson(res, 500, { error: "Внутренняя ошибка сервера" });
      }
    } finally {
      console.log(
        `${req.method} ${req.url} → ${res.statusCode} (${(performance.now() - started).toFixed(1)} ms)`,
      );
    }
  });
}

function parseNoteId(raw: string | undefined): number {
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new HttpError(400, "Некорректный ID");
  }
  return id;
}

