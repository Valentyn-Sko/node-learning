import assert from "assert";
import { describe, it } from "node:test";
import { findMap } from "../src/maps.ts";

describe('findMap', () => {
    it('должен вернуть erangel', () => {
        const result = findMap('erangel');

        assert.deepEqual(result, { id: 'erangel', name: 'Erangel', sizeMeters: 8000, image: '/maps/erangel.jpg', imageSizePx: 4096 });
    });

    it('должен вернуть "undefined"', () => {
        const result = findMap('unknown');

        assert.equal(result, undefined);
    });

    it('должен вернуть "undefined" для Erangel', () => {
        const result = findMap('Erangel');

        assert.equal(result, undefined);
    });
});

