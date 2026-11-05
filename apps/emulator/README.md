# @openwms/emulator — испытательный стенд (v0: Ozon-like)

Эмулятор в памяти: не копия маркетплейса, а стенд для WMS. Только эндпоинты, которые вызывает адаптер
(`apps/emulator/CLAUDE.md`). Состояние — в памяти, сброс — `POST /admin/reset`. Нет БД, UI, реальной авторизации.

## Запуск

```bash
pnpm --filter @openwms/emulator start      # EMULATOR_PORT (по умолчанию 8090), EMULATOR_HOST (127.0.0.1)
pnpm --filter @openwms/emulator typecheck
```

Нужен Node >= 24 (запуск `.ts` без сборки).

## Устройство

- `src/core/` — модель и логика без знания об Ozon; статусы ядра `NEW`/`PACKED`/`CANCELLED`; единственная точка времени — `core/clock.ts`.
- `src/facades/ozon/` — маршруты, схемы запросов (по `docs/api-refs/ozon/`), маппинг статусов и формата ошибок. Логики нет.
- `src/admin/` — управление стендом. `src/labels/` — PDF-этикетка (pdf-lib + bwip-js, Code128) и `GET /files/labels/{taskId}.pdf`.
- `buildApp()` из `src/app.ts` — приложение без listen (для `app.inject`).

## Эндпоинты

| Эндпоинт | Метод адаптера |
|---|---|
| `POST /v4/posting/fbs/unfulfilled/list` | `fetchOrders` |
| `POST /v3/posting/fbs/get` | `fetchOrder` |
| `POST /v4/posting/fbs/ship` | `confirmAssembly` |
| `POST /v3/posting/fbs/package-label/create` | `requestLabels` |
| `POST /v2/posting/fbs/package-label/get` | `fetchLabels` |
| `GET /files/labels/{taskId}.pdf` | `fetchLabels` (скачивание по `file_url`) |
| `POST /admin/reset`, `POST /admin/orders`, `GET /admin/state` | управление стендом |

Методы Ozon требуют непустые заголовки `Client-Id` и `Api-Key` (значения не проверяются и не логируются).

## Пример (все данные вымышленные)

```bash
B=http://127.0.0.1:8090; H=(-H 'Client-Id: test-client' -H 'Api-Key: test-key' -H 'Content-Type: application/json')
curl -XPOST $B/admin/orders -H 'Content-Type: application/json' -d '{"warehouse":{"id":1000000001,"name":"Тестовый склад"},"cutoff":"2026-01-02T09:00:00Z","lines":[{"offer_id":"TEST-SKU-001","quantity":2}]}'
curl -XPOST $B/v4/posting/fbs/unfulfilled/list "${H[@]}" -d '{"limit":100,"filter":{"statuses":["awaiting_packaging"]}}'
curl -XPOST $B/v3/posting/fbs/get "${H[@]}" -d '{"posting_number":"10000001-0001-1"}'
curl -XPOST $B/v4/posting/fbs/ship "${H[@]}" -d '{"posting_number":"10000001-0001-1","packages":[{"products":[{"product_id":1000000001,"quantity":2}]}]}'
curl -XPOST $B/v3/posting/fbs/package-label/create "${H[@]}" -d '{"posting_numbers":["10000001-0001-1"]}'
curl -XPOST $B/v2/posting/fbs/package-label/get "${H[@]}" -d '{"task_id":5000000001}'
curl -o label.pdf $B/files/labels/5000000001.pdf
curl -XPOST $B/admin/reset
```

`POST /admin/orders`: `{ warehouse: {id, name}, cutoff, lines: [{offer_id, quantity, name?, price?}] }`.
Номер отправления — `NNNNNNNN-NNNN-1` (счётчик с 10000001), SKU выдаётся по `offer_id` с 1000000001, `task_id` — с 5000000001.

## Допущения стенда (источник не описывает)

1. Повторный `ship` для `awaiting_deliver` — успех без смены состояния; для отменённого — ошибка 400.
2. `package-label/create` для отправления не в `awaiting_deliver`: 400 `rpcStatus`, задание не создаётся (для всего запроса).
3. На каждое отправление — одно задание `big_label`; задание сразу `completed`, `printed_postings_count = postings_count = 1`.
4. `sort_dir` принимается в обоих регистрах.
5. `file_url` скачивается без авторизации; хост берётся из запроса.
6. `product_id` в `ship` — SKU; состав `packages` с составом отправления не сверяется, разделение заказа не поддерживается (всегда одно отправление).
7. Подстатус после `ship` — `posting_not_in_carriage` (источник не называет); у `NEW` — `posting_created`.
8. Коды `rpcStatus.code` — из `google.rpc.Code` (3, 5, 7, 13); отказ по ключам — 403, т.к. 401 в снимке нет.
9. `unfulfilled/list` без `filter.statuses` возвращает `awaiting_packaging` и `awaiting_deliver`; сортировка по `cutoff`, затем по id; курсор — непрозрачная строка (смещение). Поддержаны фильтры `cutoff_from/to`, `statuses`, `warehouse_ids`; остальные принимаются и игнорируются (`delivering_date_*` вместе с `cutoff_*` — 400); `with.*` игнорируется.
10. В ответах только поля, нужные адаптеру и приведённые в примерах выжимок; остальные необязательные поля схем не заполняются.
11. Этикетка (INV-13): PDF 120×75 мм, пометка «ЭМУЛЯТОР — НЕ ДЛЯ ОТПРАВКИ», «Ozon-like», номер отправления, Code128 `EMUOZ<номер>`; без логотипов. Пометка продублирована в метаданных PDF (Title/Subject).
