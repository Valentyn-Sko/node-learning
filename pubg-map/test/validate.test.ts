import test from "node:test";
import assert from "node:assert/strict";
import { parseListQuery, parseSpawnInput } from "../src/validate.ts";
import { HttpError } from "../src/httpError.ts";
import { findMap, MAPS } from "../src/maps.ts";

test("parseListQuery", async (t) => {
  await t.test("использует значения по умолчанию", () => {
    const url = new URL("http://localhost/spawns");

    assert.deepEqual(parseListQuery(url), {
      limit: 50,
      offset: 0,
    });
  });

  await t.test("парсит все параметры", () => {
    const url = new URL(
      "http://localhost/spawns?type=vehicle&limit=100&offset=20",
    );

    assert.deepEqual(parseListQuery(url), {
      type: "vehicle",
      limit: 100,
      offset: 20,
    });
  });

  await t.test("принимает все допустимые type", () => {
    const types = ["vehicle", "boat", "glider", "secret-room"];

    for (const type of types) {
      const url = new URL(`http://localhost/spawns?type=${type}`);

      assert.equal(parseListQuery(url).type, type);
    }
  });

  await t.test("принимает минимальный limit", () => {
    const url = new URL("http://localhost/spawns?limit=1");

    assert.equal(parseListQuery(url).limit, 1);
  });

  await t.test("принимает максимальный limit", () => {
    const url = new URL("http://localhost/spawns?limit=200");

    assert.equal(parseListQuery(url).limit, 200);
  });

  await t.test("отклоняет некорректный type", () => {
    const url = new URL("http://localhost/spawns?type=airplane");

    assert.throws(() => parseListQuery(url), /Некорректный type/);
  });

  await t.test("отклоняет limit меньше 1", () => {
    const url = new URL("http://localhost/spawns?limit=0");

    assert.throws(
      () => parseListQuery(url),
      /limit должен быть целым числом от 1 до 200/,
    );
  });

  await t.test("отклоняет limit больше 200", () => {
    const url = new URL("http://localhost/spawns?limit=201");

    assert.throws(
      () => parseListQuery(url),
      /limit должен быть целым числом от 1 до 200/,
    );
  });

  await t.test("отклоняет дробный limit", () => {
    const url = new URL("http://localhost/spawns?limit=10.5");

    assert.throws(
      () => parseListQuery(url),
      /limit должен быть целым числом от 1 до 200/,
    );
  });

  await t.test("отклоняет отрицательный offset", () => {
    const url = new URL("http://localhost/spawns?offset=-1");

    assert.throws(
      () => parseListQuery(url),
      /offset должен быть целым неотрицательным числом/,
    );
  });

  await t.test("отклоняет дробный offset", () => {
    const url = new URL("http://localhost/spawns?offset=1.5");

    assert.throws(
      () => parseListQuery(url),
      /offset должен быть целым неотрицательным числом/,
    );
  });

  await t.test("отклоняет нечисловой offset", () => {
    const url = new URL("http://localhost/spawns?offset=abc");

    assert.throws(
      () => parseListQuery(url),
      /offset должен быть целым неотрицательным числом/,
    );
  });
});

const erangel = findMap("erangel");
const karakin = findMap("karakin");

test("parseSpawnInput", async (t) => {
  assert.ok(erangel && karakin);
  await t.test("валидный ввод возвращает объект с обрезанным note", () => {
    const body = {
      type: "vehicle",
      x: 1200.5,
      y: 3400,
      note: "  у моста  ",
    };

    assert.deepEqual(parseSpawnInput(body, erangel), {
      type: "vehicle",
      x: 1200.5,
      y: 3400,
      note: "у моста",
    });
  });

  await t.test("без note возвращает пустую строку", () => {
    const body = {
      type: "boat",
      x: 100,
      y: 200,
    };

    assert.deepEqual(parseSpawnInput(body, erangel), {
      type: "boat",
      x: 100,
      y: 200,
      note: "",
    });
  });

  await t.test("отклоняет x в виде строки", () => {
    const body = {
      type: "vehicle",
      x: "100",
      y: 200,
    };

    assert.throws(
      () => parseSpawnInput(body, erangel),
      (error) => error instanceof HttpError && error.statusCode === 400,
    );
  });

  await t.test("принимает минимальную координату 0", () => {
    const body = {
      type: "vehicle",
      x: 0,
      y: 0,
    };

    assert.equal(parseSpawnInput(body, erangel).x, 0);
  });

  await t.test("принимает максимальную координату 8000", () => {
    const body = {
      type: "vehicle",
      x: 8000,
      y: 8000,
    };

    assert.equal(parseSpawnInput(body, erangel).x, 8000);
  });

  await t.test("отклоняет отрицательную координату", () => {
    const body = {
      type: "vehicle",
      x: -1,
      y: 100,
    };

    assert.throws(
      () => parseSpawnInput(body, erangel),
      (error) => error instanceof HttpError && error.statusCode === 400,
    );
  });

  await t.test("отклоняет координату больше размера карты", () => {
    const body = {
      type: "vehicle",
      x: 8001,
      y: 100,
    };
    assert.throws(
      () => parseSpawnInput(body, erangel),
      (error) => error instanceof HttpError && error.statusCode === 400,
    );
  });

  await t.test("отклоняет NaN", () => {
    const body = {
      type: "vehicle",
      x: NaN,
      y: 100,
    };

    assert.throws(
      () => parseSpawnInput(body, erangel),
      (error) => error instanceof HttpError && error.statusCode === 400,
    );
  });

  await t.test("отклоняет Infinity", () => {
    const body = {
      type: "vehicle",
      x: Infinity,
      y: 100,
    };
    assert.throws(
      () => parseSpawnInput(body, erangel),
      (error) => error instanceof HttpError && error.statusCode === 400,
    );
  });

  await t.test("учитывает размер конкретной карты (Karakin)", () => {
    const body = {
      type: "vehicle",
      x: 2500,
      y: 100,
    };
    assert.throws(
      () => parseSpawnInput(body, karakin),
      (error) => error instanceof HttpError && error.statusCode === 400,
    );
  });

  await t.test("отклоняет null вместо body", () => {
    assert.throws(
      () => parseSpawnInput(null, erangel),
      (error) => error instanceof HttpError && error.statusCode === 400,
    );
  });

  await t.test("отклоняет массив вместо body", () => {
    assert.throws(
      () => parseSpawnInput([], erangel),
      (error) => error instanceof HttpError && error.statusCode === 400,
    );
  });

  await t.test("отклоняет неизвестный type", () => {
    const body = {
      type: "airplane",
      x: 100,
      y: 200,
    };

    assert.throws(
      () => parseSpawnInput(body, erangel),
      (error) => error instanceof HttpError && error.statusCode === 400,
    );
  });

  await t.test("отклоняет note длиннее 200 символов", () => {
    const body = {
      type: "vehicle",
      x: 100,
      y: 200,
      note: "a".repeat(201),
    };

    assert.throws(
      () => parseSpawnInput(body, erangel),
      (error) => error instanceof HttpError && error.statusCode === 400,
    );
  });

  await t.test("отклоняет y больше размера карты", () => {
    const body = {
      type: "vehicle",
      x: 100,
      y: 8001,
    };

    assert.throws(
      () => parseSpawnInput(body, erangel),
      (error) => error instanceof HttpError && error.statusCode === 400,
    );
  });

  await t.test("отклоняет отсутствующий x", () => {
    const body = {
      type: "vehicle",
      y: 100,
    };

    assert.throws(
      () => parseSpawnInput(body, erangel),
      (error) => error instanceof HttpError && error.statusCode === 400,
    );
  });

  await t.test("отклоняет note нестрокового типа", () => {
    const body = {
      type: "vehicle",
      x: 100,
      y: 200,
      note: 123,
    };

    assert.throws(
      () => parseSpawnInput(body, erangel),
      (error) => error instanceof HttpError && error.statusCode === 400,
    );
  });

  await t.test("принимает note длиной ровно 200 символов", () => {
    const body = {
      type: "vehicle",
      x: 100,
      y: 200,
      note: "a".repeat(200),
    };

    const result = parseSpawnInput(body, erangel);

    assert.equal(result.note.length, 200);
  });
});
