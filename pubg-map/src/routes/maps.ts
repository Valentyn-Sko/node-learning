import { sendJson } from "../helpers/sendJson.helper.ts";
import { HttpError } from "../httpError.ts";
import { findMap, MAPS } from "../maps.ts";
import type { Router } from "../router.ts";

export function registerMapRoutes(router: Router): void {
  const maps = MAPS;
  router.get("/api/maps", ({ res }) => {
    sendJson(res, 200, { maps });
  });
  router.get("/api/maps/:mapId", ({ res, params }) => {
    console.log(params.mapId);
    if (params.mapId) {
      const map = findMap(params.mapId);
      if (map) {
        sendJson(res, 200, { map });
      } else {
        throw new HttpError(404, "Map not found");
      }
    }
  });
}
