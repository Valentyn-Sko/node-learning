# PUBG Spawn Map API

Сервер для просмотра и управления точками спавна на картах PUBG.

## Запуск

Установить зависимости:

```bash
npm install
```

Запустить сервер (используй соответствующий скрипт из `package.json`):

```bash
npm run pubg:dev
```

По умолчанию сервер доступен по адресу:

`http://localhost:3000`

## Переменные окружения

| Переменная | По умолчанию | Описание |
|---|---|---|
| `PORT` | `3000` | Порт HTTP-сервера |
| `DATA_FILE` | `pubg-map/data/spawns.json` | Путь к файлу хранения спавнов |

Пример запуска:

```bash
PORT=4000 DATA_FILE=./data/test.json node --watch pubg-map/src/server.ts
```

## API

### Проверка сервера

`GET /health`

Ответ `200`:

```json
{
  "status": "ok"
}
```

### Получение списка карт

`GET /api/maps`

Возвращает список всех доступных карт.

Пример:

```bash
curl http://localhost:3000/api/maps
```

Ответ `200`:

```json
{
  "maps": [
    {
      "id": "erangel",
      "name": "Erangel",
      "sizeMeters": 8000,
      "image": "/maps/Erangel_Main_Low_Res.png",
      "imageSizePx": 4096
    },
    {
      "id": "miramar",
      "name": "Miramar",
      "sizeMeters": 8000,
      "image": "/maps/Miramar_Main_Low_Res.png",
      "imageSizePx": 4096
    },
    {
      "id": "sanhok",
      "name": "Sanhok",
      "sizeMeters": 4000,
      "image": "/maps/Sanhok_Main_Low_Res.png",
      "imageSizePx": 4096
    },
    {
      "id": "karakin",
      "name": "Karakin",
      "sizeMeters": 2000,
      "image": "/maps/Karakin_Main_Low_Res.png",
      "imageSizePx": 4096
    }
  ]
}
```

### Получение информации о карте

`GET /api/maps/:mapId`

Возвращает информацию о конкретной карте.

Пример:

```bash
curl http://localhost:3000/api/maps/erangel
```

Ответ `200`:

```json
{
  "map": {
    "id": "erangel",
    "name": "Erangel",
    "sizeMeters": 8000,
    "image": "/maps/Erangel_Main_Low_Res.png",
    "imageSizePx": 4096
  }
}
```

Если карта не найдена, возвращается `404 Not Found`:

```json
{
  "error": "Карта unknown-map не найдена"
}
```

### Получение спавнов карты

`GET /api/maps/:mapId/spawns`

Ответ `200`:

```json
{
  "items": [],
  "total": 0
}
```

Поддерживаются параметры фильтрации и пагинации:

| Параметр | Описание |
|---|---|
| `type` | Тип спавна |
| `limit` | Количество записей (1–200, по умолчанию 50) |
| `offset` | Смещение (по умолчанию 0) |

Пример:

```bash
curl "http://localhost:3000/api/maps/erangel/spawns?type=vehicle&limit=20&offset=0"
```

### Создание спавна

`POST /api/maps/:mapId/spawns`

Тело запроса:

```json
{
  "type": "vehicle",
  "x": 100,
  "y": 200,
  "note": "Возле дороги"
}
```

Пример:

```bash
curl -X POST http://localhost:3000/api/maps/erangel/spawns \
  -H "Content-Type: application/json" \
  -d '{"type":"vehicle","x":100,"y":200,"note":"Возле дороги"}'
```

Ответ `201`:

```json
{
  "spawn": {
    "id": 1,
    "mapId": "erangel",
    "type": "vehicle",
    "x": 100,
    "y": 200,
    "note": "Возле дороги",
    "createdAt": "2026-12-10T10:00:00.000Z"
  }
}
```

Если в пределах 5 метров уже существует спавн того же типа на этой карте, возвращается `409 Conflict`.

### Удаление спавна

`DELETE /api/maps/:mapId/spawns/:id`

Пример:

```bash
curl -X DELETE http://localhost:3000/api/maps/erangel/spawns/1
```

Ответ `204 No Content`.

Если спавн не найден, возвращается `404 Not Found`.

## Типы спавнов

- `vehicle` — транспорт
- `boat` — лодка
- `glider` — глайдер
- `secret-room` — секретная комната

## HTTP-статусы

| Код | Описание |
|---|---|
| `200` | Успешный запрос |
| `201` | Спавн создан |
| `204` | Спавн удалён |
| `400` | Некорректные данные |
| `404` | Карта или спавн не найдены |
| `405` | Метод не поддерживается |
| `409` | Конфликт: похожий спавн уже существует |
| `413` | Слишком большое тело запроса |
| `415` | Неподдерживаемый Content-Type |
| `500` | Внутренняя ошибка сервера |