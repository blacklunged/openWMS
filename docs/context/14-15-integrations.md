## 14. Интеграции с маркетплейсами

### 14.1. Доступность для тестирования

| Площадка | Что есть | Нужен кабинет? | Вывод |
|---|---|---|---|
| Wildberries | Песочница `*-api-sandbox.wildberries.ru` со случайными данными (в т.ч. FBS), OpenAPI-спецификации | **Да**, токен «Тестовый контур» выдаётся в кабинете | только если знакомый продавец выпустит тестовый токен |
| Ozon | Только боевая среда `api-seller.ozon.ru`; старая тестовая среда упоминается в устаревших материалах; OpenAPI-спецификация на странице документации (https://docs.ozon.ru/api/seller/) | — | работаем с эмулятором |
| Яндекс Маркет | Официальная OpenAPI-спецификация на GitHub (`yandex-market/yandex-market-partner-api`) | Нет | мок строится по спецификации |

Снимки спецификаций всех трёх площадок лежат в `docs/api-refs/_specs/`; источники, даты получения и хэши — `docs/api-refs/_specs/SOURCES.md`. WB: спецификации по разделам со страницы https://dev.wildberries.ru/en/swagger/.

### 14.2. Ozon Seller API — как устроен запрос

- База: `https://api-seller.ozon.ru`.
- Авторизация: заголовки `Client-Id` (ID кабинета) и `Api-Key` (выдаются в кабинете: «Настройки → Seller API»). Также поддерживается OAuth (для приложений).
- Почти все методы — `POST` с JSON, даже чтение.
- Ключи имеют роли и **срок действия** (`/v1/roles` возвращает `expires_at`).
- `v4/posting/fbs/unfulfilled/list` и `v4/posting/fbs/list`: пагинация курсором (`cursor` в запросе и ответе) + признак `has_next`, `limit` (у `unfulfilled/list` максимум 100). Фильтры `unfulfilled/list`: `cutoff_from`/`cutoff_to`, `delivering_date_from`/`delivering_date_to`, `statuses`, `warehouse_ids`, `last_changed_status_date`, `delivery_method_ids`, `provider_ids`. Взаимоисключаемость фильтра по cutoff и по дате передачи в доставку (было в старой документации) в спецификации v4 не подтверждена — проверить перед реализацией.
- Статусы отправления: `awaiting_registration`, `acceptance_in_progress`, `awaiting_approve`, `awaiting_packaging`, `awaiting_deliver`, `arbitration`, `client_arbitration`, `delivering`, `driver_pickup`, `delivered`, `cancelled`, `not_accepted` (не принят в СЦ), `sent_by_seller`.

**Методы FBS-цепочки (сверено со снимком спецификации от 2026-11-04, `docs/api-refs/_specs/SOURCES.md`; версии часто меняются — сверять перед реализацией):**

| Шаг WMS | Метод Ozon |
|---|---|
| Склады продавца | `/v2/warehouse/list` (`limit`, `cursor`, `warehouse_ids`; `/v1/warehouse/list` отключался 07.04.2026) |
| Новые заказы | `/v4/posting/fbs/unfulfilled/list` (`/v3/…` отключён с 31.08.2026) |
| Изменения/история | `/v4/posting/fbs/list` (`/v3/…` отключён с 31.08.2026) |
| Детали | `/v3/posting/fbs/get` |
| Поиск по ШК отправления | `/v2/posting/fbs/get-by-barcode` |
| Коды ЧЗ | `/v5/fbs/posting/product/exemplar/validate`, `/v6/fbs/posting/product/exemplar/set`, `/v5/fbs/posting/product/exemplar/status`, `/v6/fbs/posting/product/exemplar/create-or-get` (v4 в спецификации нет) |
| Подтверждение сборки | `/v4/posting/fbs/ship` (частичная — `/v4/posting/fbs/ship/package`) |
| Этикетка | асинхронно: `/v3/posting/fbs/package-label/create` (`posting_numbers` → `tasks`) → `/v2/posting/fbs/package-label/get` (`task_id` → `status`, `file_url`, `error`). Методы `/v2/posting/fbs/package-label` и `…/create` отключены с 02.11.2026; с 05.10.2026 новый формат этикеток |
| Отгрузка и акт | `/v2/carriage/delivery/list` (доступные действия) → `/v1/carriage/create` (→ `carriage_id`) → при необходимости `/v1/carriage/set-postings` → `/v1/carriage/approve`; затем документы `/v2/posting/fbs/act/get-pdf`, `/v2/posting/fbs/act/check-status`, `/v2/posting/fbs/act/get-barcode`; статус отгрузки — `/v1/carriage/get`. Метод `/v2/posting/fbs/act/create` отключается 07.09.2026 (замена — `/v1/carriage/create` + `/v1/carriage/approve`). Методы «цифрового акта» (`/v2/posting/fbs/digital/act/*`) помечены устаревшими |
| Отмена продавцом | `/v2/posting/fbs/cancel`, `/v2/posting/fbs/cancel-reason/list` |
| Остатки | `/v2/products/stocks`: `stocks[]` — `offer_id`, `product_id`, `stock`, `warehouse_id`; до 100 пар товар-склад за запрос, до 80 запросов в минуту с аккаунта, одну пару можно обновлять раз в 30 с (иначе `TOO_MANY_REQUESTS` в `result.errors`) |
| Push-уведомления | `/v1/notification/set`, `…/list`, `…/push-type/list`, `…/check`, `…/enable`, `…/update`, `…/delete` (в прежней версии контекста — «бета с апреля 2026»; в спецификации не подтверждено) |
| Проверка ключа | `/v1/roles` → `expires_at`, `roles[]` |

**Авторизация в спецификации:** заголовки `Client-Id` и `Api-Key` описаны параметрами каждого метода (`securitySchemes` в спецификации нет).

**Вывод:** версии методов живут **только в адаптере Ozon**, пути собраны в одном месте (`OZON_ENDPOINTS`); следить за разделом News документации / Telegram-каналом Seller API. Поля запросов/ответов брать из актуальной документации, а не из старых примеров.

### 14.3. Модели FBS разных площадок

- **Ozon:** отправление (posting) со статусами `awaiting_packaging → awaiting_deliver → delivering…`, акты и отгрузки.
- **WB:** сборочные задания добавляются в поставку; поставка закрывается и передаётся в доставку (QR поставки). Стикеры заданий.
- **ЯМ:** заказ → грузоместа (коробки) → отгрузка.

Нужна единая внутренняя модель и маппинг статусов (материал для главы «Проектирование»).

### 14.4. Адаптер WMS

Единый интерфейс: получить заказы, получить заказ, подтвердить сборку с грузоместами (+ коды ЧЗ), запросить этикетки (`requestLabels` — синхронно или задание) и получить их (`fetchLabels`, `NOT_READY` → повтор), создать/закрыть отгрузку, получить документы, отправить остатки, отменить, получить склады, проверить ключ, получить коды из карточек (`fetchListingBarcodes` — для алиасов и отчёта о согласованности).

**Возможности площадки (`capabilities`)**, чтобы ядро не знало деталей:
- единица этикетки: `POSTING_PACKAGE` (Ozon) / `ASSEMBLY_TASK` (WB) / `BOX` (ЯМ);
- момент доступности этикетки: `PACK_CONFIRMED` / `ADDED_TO_SHIPMENT` / `BOXES_SET`;
- форматы этикеток: `PDF` / `ZPL` / `PNG`;
- асинхронность получения этикеток;
- для WB: заказ покупателя приходит несколькими заданиями → `Package` на каждое создаётся автоматически.

Сопоставление строки заказа с товаром — по артикулу продавца через `MarketplaceListing`, не по штрихкоду.
Источник учётных данных — абстракция: `StaticCredentials` (реализуется) / `OAuthCredentials` (только интерфейс и описание).
Устойчивость: ретраи с экспоненциальной задержкой и джиттером, лимитеры, идемпотентность, outbox. Все времена UTC.

### 14.5. Подключение аккаунта (Ozon)

1. Проверка ключа и ролей (`/v1/roles`): нужные права, `expires_at`.
2. Получение складов (`/v2/warehouse/list`) → продавец выбирает, какой FBS-склад на Ozon = наш физический склад. **WMS забирает только отправления своего склада** (у продавца могут быть другие FBS-склады).
3. Сохранение аккаунта (ключ зашифрован), создание строк `SyncState`.

### 14.6. Wildberries — FBS-цепочка (по снимку спецификаций от 2026-11-05)

- Базы (по тексту описаний): `https://marketplace-api.wildberries.ru` (заказы, поставки, склады, остатки), `https://content-api.wildberries.ru`; у каждой есть песочница `…-sandbox.wildberries.ru`. Поле `servers` в спецификациях почти везде пусто.
- Авторизация: заголовок `Authorization` (схема `HeaderApiKey`).
- Лимит категории «заказы FBS, поставки, пропуска, автовозвраты» — на аккаунт продавца: 300 запросов в минуту, интервал 200 мс, всплеск 20 запросов (из описания методов раздела `03-orders-fbs`).
- Статусы сборочного задания: `supplierStatus` — `new`, `confirm`, `complete`, `cancel` (меняет только продавец); `wbStatus` — `waiting`, `sorted`, `sold`, `canceled`, `canceled_by_client`, `declined_by_client`, `defect`, `ready_for_pickup`, `postponed_delivery`, `accepted_by_carrier`, `sent_to_carrier`.

| Шаг WMS | Метод WB |
|---|---|
| Проверка соединения | `GET /ping` |
| Данные продавца | `GET /api/v1/seller-info` |
| Склады продавца | `GET /api/v3/warehouses` |
| Новые задания | `GET /api/v3/orders/new` |
| Задания (история) | `GET /api/v3/orders` (`limit`, `next`, `dateFrom`, `dateTo`) |
| Статусы заданий | `POST /api/v3/orders/status` (`orders` → `supplierStatus`, `wbStatus`) |
| Отмена | `PATCH /api/v3/orders/{orderId}/cancel` |
| Создать поставку | `POST /api/v3/supplies` (`name` → `id`) |
| Добавить задания в поставку | `PATCH /api/marketplace/v3/supplies/{supplyId}/orders` (`orders`) |
| Поставка: детали, список | `GET /api/v3/supplies/{supplyId}`, `GET /api/v3/supplies` |
| Стикеры заданий | `POST /api/v3/orders/stickers` (`type` — `svg`/`zplv`/`zplh`/`png`; `width` 58 или 40; `height` 40 или 30) |
| Передать поставку в доставку | `PATCH /api/v3/supplies/{supplyId}/deliver` |
| QR поставки | `GET /api/v3/supplies/{supplyId}/barcode` (`type`) |
| Коды ЧЗ и метки | `PUT /api/v3/orders/{orderId}/meta/sgtin` (также `uin`, `imei`, `gtin`, `expiration`), `POST /api/marketplace/v3/orders/meta` |
| Остатки | `PUT /api/v3/stocks/{warehouseId}` (`stocks`), чтение — `POST /api/v3/stocks/{warehouseId}` (`chrtIds`) |

Метод, аналогичный Ozon `/v1/roles` (срок действия токена), в разделах `01-general`, `02-items`, `03-orders-fbs` не найден: источник для потока `key_health` у WB нужно выбрать (например, `GET /ping`) — решение автора.

### 14.7. Яндекс Маркет — FBS-цепочка (по снимку коммита `96f7b9b`, 2026-10-29)

- База: `https://api.partner.market.yandex.ru`. Авторизация: заголовок `Api-Key` (схема `ApiKey`) или OAuth.
- Статусы заказа (`order.status`): `PLACING`, `RESERVED`, `UNPAID`, `PROCESSING`, `DELIVERY`, `PICKUP`, `DELIVERED`, `CANCELLED`, `PENDING`, `PARTIALLY_RETURNED`, `RETURNED`, `UNKNOWN`; подстатусов (`order.substatus`) в спецификации более сотни — полный перечень брать из неё.
- Описания методов содержат остатки разметки шаблонизатора документации (`{% include … %}`); при составлении выжимок их игнорировать.

| Шаг WMS | Метод ЯМ |
|---|---|
| Магазины (кампании) | `GET /v2/campaigns` |
| Склады | `POST /v3/businesses/{businessId}/warehouses` (`GET /v2/businesses/{businessId}/warehouses` помечен устаревшим; `POST /v2/…` в спецификации остаётся) |
| Заказы | `POST /v1/businesses/{businessId}/orders` (`orderIds`, `statuses`, `campaignIds`, `dates`; `pageToken`, `limit`). `GET /v2/campaigns/{campaignId}/orders` и `…/{orderId}` помечены устаревшими |
| Статус заказа | `PUT /v2/campaigns/{campaignId}/orders/{orderId}/status`, пакетно — `POST /v2/campaigns/{campaignId}/orders/status-update` |
| Коробки (грузоместа) и коды маркировки | `PUT /v2/campaigns/{campaignId}/orders/{orderId}/boxes` (`boxes[].items[]`, `instances[].cis` и др.); `PUT …/orders/{orderId}/identifiers` |
| Ярлыки | `GET …/orders/{orderId}/delivery/labels` (PDF, все коробки), `GET …/delivery/shipments/{shipmentId}/boxes/{boxId}/label` (PDF, одна коробка), `GET …/delivery/labels/data` (данные для самостоятельной печати) |
| Отгрузки | `PUT /v2/campaigns/{campaignId}/first-mile/shipments` (поиск), `GET …/first-mile/shipments/{shipmentId}`, подтверждение — `POST …/first-mile/shipments/{shipmentId}/confirm` |
| Акты | `GET …/first-mile/shipments/{shipmentId}/act` (PDF), `…/inbound-act`, `…/transportation-waybill`, `…/discrepancy-act` |
| Отмена покупателем | `PUT /v2/campaigns/{campaignId}/orders/{orderId}/cancellation/accept` |
| Остатки | `PUT /v2/campaigns/{campaignId}/offers/stocks` (`skus`); чтение — `POST /v2/campaigns/{campaignId}/offers/stocks` |
| Проверка токена | `POST /v2/auth/token` |

Превышение лимита ЯМ сообщает ответом `420` (`ApiLimitErrorResponse`, «Превышено ограничение на доступ к ресурсу»), а не `429`: адаптер должен обрабатывать оба кода. Числовых лимитов запросов в спецификации нет: в описаниях методов стоят подстановки `{% include … method_limits … %}`, а ссылка на `concepts/error-codes.md` ведёт в файлы, не входящие в снимок — лимиты брать из документации площадки.

## 15. Опрос API и лимиты

### 15.1. Единица опроса

**Аккаунт площадки × поток данных.** У каждого — расписание, курсор, лимиты, состояние ошибок. 1 продавец или 200 — разница только в количестве строк.

`SyncState`: аккаунт, поток (`orders_new`, `changes`, `cancellations`, `returns`, `reconcile`, `key_health`), курсор, `next_run_at`, `interval_sec`, `last_success_at`, `last_error`, `consecutive_failures`.

### 15.2. Планировщик через БД

Цикл раз в несколько секунд забирает потоки, у которых `next_run_at <= now()`, через `UPDATE … WHERE id IN (SELECT … ORDER BY next_run_at LIMIT 50 FOR UPDATE SKIP LOCKED)` (сразу сдвигает `next_run_at` как страховку) → задача в pg-boss с `singletonKey = accountId:stream`. Сортировка по `next_run_at` даёт справедливость. Расписание — данные, а не сотни cron-выражений.

### 15.3. Потоки для Ozon

| Поток | Метод | Как работает | Интервал |
|---|---|---|---|
| `orders_new` | `unfulfilled/list` (`awaiting_packaging`, окно cutoff) | **снимок состояния**: сравнить с WMS; новые → создать; исчезнувшие из снимка, но «ждущие сборки» в WMS → проверить через `get` (отменён? собран вручную в кабинете?) | 30–60 с, ближе к cut-off 15–30 с |
| `changes` | `list` за скользящее окно | отмены, `not_accepted`, `delivering` | 2–5 мин |
| `reconcile` | `list`/`get` по активным | полная сверка | 1–3 ч |
| `returns` | методы возвратов | | 15–30 мин |
| `key_health` | `/v1/roles` | срок ключа, предупреждение заранее | раз в сутки |

Фильтровать по `warehouse_id` своего склада. Продавец может параллельно нажимать что-то в кабинете — WMS должна это переживать.

### 15.4. Общие правила

- Курсор с перекрытием (на несколько минут назад) + идемпотентный upsert; ограничение страниц за проход (крупный продавец не блокирует очередь).
- **Лимитеры:** иерархия «сервис → аккаунт → группа методов» (Bottleneck.Group в памяти; в on-premise уровень «сервис» не ограничивает) + глобальный лимит одновременных запросов. Не хардкодить чужие цифры лимитов — брать из документации, адаптироваться по ответам.
- **Ошибки:** `429` (у ЯМ — `420`) → пауза по `Retry-After`/заголовкам, замедлить только этот аккаунт; `5xx`/таймаут → backoff 30 с → … → 15 мин с джиттером; `401/403` → `AUTH_ERROR`, стоп, уведомление продавцу; ошибка разбора → лог «сырого» ответа, курсор не двигать; N неудач подряд → circuit breaker. Метод отключён (у всех аккаунтов сразу) → алерт разработчику. Бизнес-ошибка `ship` → не ретраить вслепую, заказ «проблемный» с текстом.
- **Адаптивные интервалы:** чаще перед cut-off, реже ночью и у неактивных аккаунтов.
- **Push как триггер, опрос как источник правды:** уведомление → `next_run_at = now()` для потока; URL вида `/hooks/ozon/{accountId}` (COULD).
- **Исходящие запросы** через тот же лимитер аккаунта с приоритетами: 1) подтверждение сборки и этикетка (ждёт человек), 2) опрос заказов и отмен, 3) документы отгрузок, 4) остатки (объединение пачкой раз в N секунд), 5) сверка/каталог.
- Асинхронные операции Ozon (этикетки через `/create`, акты через `check-status`) — короткоживущие задачи «создал → проверь через 5–10 с → скачай/перезапланируй».
- **Мониторинг:** статус подключения, отставание опроса, ошибки, использование лимита; алерт «нет успешного опроса X минут, cut-off < 1 ч».
- **Нагрузка:** 100 аккаунтов × 3 площадки × 4 потока ≈ 10–20 rps — один процесс Node справляется; ограничение — лимиты площадок.

### 15.5. Лимиты по факту

Лимиты считаются **по аккаунту продавца/токену**, а не по IP (WB: общий лимит категории «Маркетплейс» на аккаунт продавца, token bucket, заголовки `X-Ratelimit-Retry`, `X-Ratelimit-Reset`, `X-Ratelimit-Limit`; Ozon: по `Client-Id` и группам методов). Защита от DDoS у площадок есть — нужна дисциплина трафика (без штормов ретраев). Ротация IP для обхода лимитов — **запрещено** (нарушение правил площадок, блокировка).
