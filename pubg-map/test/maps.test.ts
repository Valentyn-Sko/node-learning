import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findMap, MAPS } from "../src/maps.ts";

describe("findMap", () => {
  it("должен вернуть erangel", () => {
    const result = findMap("erangel");

    assert.deepEqual(result, {
      id: "erangel",
      name: "Erangel",
      sizeMeters: 8000,
      image: "/maps/Erangel_Main_Low_Res.png",
      imageSizePx: 4096,
    });
  });

  it('должен вернуть "undefined"', () => {
    const result = findMap("unknown");

    assert.equal(result, undefined);
  });

  it('должен вернуть "undefined" для Erangel', () => {
    const result = findMap("Erangel");

    assert.equal(result, undefined);
  });

  it("id карт уникальны", () => {
    const ids = MAPS.map((m) => m.id);
    assert.equal(new Set(ids).size, ids.length);
  });
});
