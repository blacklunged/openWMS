Статус: одобрено автором (2026-11-05); фаза 1 выполнена, в работе: фаза 4

Решения автора: этикетка — PDF + `GET /files/labels/{taskId}.pdf`; задание на этикетку сразу `completed`; один кабинет, ключи проверяются на непустоту; отмена (`/admin/events/cancel`) — не в v0; вырезку схем Ozon для контрактных тестов **коммитить в репозиторий** (автор принял решение, несмотря на то что условия использования спецификации не проверены — `_specs/SOURCES.md`).

# 002. Эмулятор v0: ядро заказов + admin API + фасад Ozon

Общее для всех брифов задачи.

- Задача: 002-emulator-v0-ozon
- Рабочая ветка: `task/002-emulator-v0-ozon` (от `main`, коммит контракта задачи 001 уже в `main`)
- Приоритет по MoSCoW: MUST (эмулятор Ozon-подобного API, `16-emulator.md §16.3`, итерация v0 из `§16.9`)
- Контракт: **не меняется**. Фазы 2–3 (contract-owner, коммит контракта) пропускаются. Эмулятор НЕ импортирует `@openwms/shared`: он имитирует внешний мир и использует собственные модели по спецификации Ozon (INV-04 в обратную сторону — площадка ничего не знает о WMS). Контракт `packages/shared` и `marketplace-adapter.port.ts` читается только для сверки, что эндпоинты покрывают методы порта `fetchOrders`, `fetchOrder`, `confirmAssembly`, `requestLabels`, `fetchLabels`.
- Затронутые инварианты: INV-13 (этикетки), INV-17 (вымышленные данные в фикстурах и примерах), INV-02 (время — одна точка `now()` в ядре эмулятора, без разбросанных `new Date()`; полноценный SimClock — вне объёма), INV-12 (статусы ядра эмулятора — константы в одном файле ядра; статусы Ozon — только в фасаде).
- Чек-лист «эндпоинт ↔ метод адаптера» (`apps/emulator/CLAUDE.md`, правило 1):

| Эндпоинт эмулятора | Кто вызывает (метод порта) |
|---|---|
| `POST /v4/posting/fbs/unfulfilled/list` | `fetchOrders` |
| `POST /v3/posting/fbs/get` | `fetchOrder` |
| `POST /v4/posting/fbs/ship` | `confirmAssembly` |
| `POST /v3/posting/fbs/package-label/create` | `requestLabels` |
| `POST /v2/posting/fbs/package-label/get` | `fetchLabels` |
| `GET /files/labels/{taskId}.pdf` (не метод Ozon) | `fetchLabels` (скачивание по `file_url`) — требует подтверждения автора, см. вопрос 1 |
| `POST /admin/reset`, `POST /admin/orders`, `GET /admin/state` | не адаптер: управление стендом (`16-emulator.md §16.2`) |

Порядок фаз: 0 план (этот файл) → **стоп, «ок»** → 1 `api-researcher` (5 выжимок) → 4 `emulator-worker` (один, один worktree) → 5 `test-writer` → 6 `reviewer` → 7 сведение → 8 `adr-writer` → 9 сводка. Параллельности нет: фаза 1 нужна до фазы 4, воркер реализации один.

## Допущения стенда (после фазы 1; источник не описывает — фиксировать в README эмулятора и в «Решениях для ADR»)
1. Повторный `ship` для отправления в `awaiting_deliver` — успех без смены состояния.
2. `package-label/create` для отправления не в `awaiting_deliver`: ответ ошибки `rpcStatus` с кодом 400 и пояснением; задание не создаётся.
3. На каждое отправление `create` возвращает одно задание `big_label`; `posting_numbers` принимает 1–1000.
4. `sort_dir` в `unfulfilled/list` принимать в обоих регистрах (`asc`/`ASC`).
5. Скачивание по `file_url` без авторизации.
6. В `ship` `products[].product_id` — это Ozon SKU, не `offer_id`: ядро хранит `sku` рядом с `offer_id`.
7. В формальной схеме снимка есть ошибки (`jw_uin` в `get` с `type: "array of strings"`; у ответа `ship` `result`/`additional_data` и у `related_postings.related_posting_numbers` нет `type: array`) — `test-writer` учитывает это при валидации по вырезке и перечисляет отступления в отчёте.

---

# 002-A. Выжимки Ozon для пяти методов — api-researcher

- Задача: 002-emulator-v0-ozon
- Воркер: api-researcher
- Фаза: 1
- Приоритет по MoSCoW: MUST

## Цель
Получить проверяемые выжимки ровно по пяти методам Ozon, которые вызывает адаптер и должен имитировать эмулятор. Полные списки полей запросов/ответов нужны эмулятору (DTO строятся по ним), а не только поля, используемые адаптером.

## Что прочитать
- `docs/api-refs/README.md` — формат и правила выжимок.
- `docs/api-refs/_specs/SOURCES.md` — источник и хэш снимка.
- `docs/api-refs/_specs/ozon/swagger.json` — первичный источник (пути ниже; в git не входит, лежит локально).
- `docs/context/14-15-integrations.md §14.2` — ориентиры по методам и статусам (сверять со снимком, не копировать).
- `docs/context/06-invariants.md`.

## Методы (и только они)
1. `POST /v4/posting/fbs/unfulfilled/list` → `docs/api-refs/ozon/posting-fbs-unfulfilled-list.md`
2. `POST /v3/posting/fbs/get` → `docs/api-refs/ozon/posting-fbs-get.md`
3. `POST /v4/posting/fbs/ship` → `docs/api-refs/ozon/posting-fbs-ship.md`
4. `POST /v3/posting/fbs/package-label/create` → `docs/api-refs/ozon/posting-fbs-package-label-create.md`
5. `POST /v2/posting/fbs/package-label/get` → `docs/api-refs/ozon/posting-fbs-package-label-get.md`

В снимке все пять есть и не помечены `deprecated`. Для каждого: полная схема запроса и ответа с вложенными объектами (со ссылками на `$ref`-схемы раскрытыми), обязательность полей, enum-значения (статусы отправления, статусы задания на этикетку), коды и формат ошибок, лимиты. В «Статус метода» учесть предупреждения об отключении из текста описания (в `§14.2` указано: `/v2/posting/fbs/package-label` и его `…/create` отключены с 02.11.2026 — проверить, затрагивает ли это `/v3/…/create` и `/v2/…/get`, и записать, что именно сказано в источнике). Отдельно: как в источнике описано соответствие статусов отправления и результата `ship` (`awaiting_packaging` → `awaiting_deliver`), и что происходит с этикеткой для отправления не в `awaiting_deliver`.

## Разрешённые пути
- `docs/api-refs/ozon/**` (только пять файлов выше).

## Запрещённые пути
- Всё остальное. Код не пишется.

## Вне объёма
- Любые другие методы Ozon, WB, ЯМ. Обновление `docs/api-refs/README.md`.
- Догадки: чего нет в снимке — раздел «Не подтверждено источником» и вопрос в отчёте.

## Критерии приёмки
- [ ] Пять файлов по формату `docs/api-refs/README.md`, дата сверки 2026-11-05 или позже.
- [ ] Каждое поле запроса/ответа из снимка перенесено (без сокращений «на глаз»).
- [ ] В примерах только вымышленные значения (INV-17).
- [ ] Раздел «Не подтверждено источником» заполнен или «нет».

## Инварианты под риском
- INV-17 — примеры без реальных идентификаторов.

## Что вернуть
Отчёт строго по `docs/agents/REPORT_TEMPLATE.md`; вопросы автору — только в разделе «Вопросы».

---

# 002-B. Ядро, admin API и фасад Ozon — emulator-worker

- Задача: 002-emulator-v0-ozon
- Воркер: emulator-worker
- Фаза: 4 (после «ок» автора и фазы 1)
- Приоритет по MoSCoW: MUST

## Цель
Рабочий `apps/emulator` (Fastify, TypeScript strict), который в памяти хранит заказы, позволяет создавать их вручную через admin API и отдаёт их по пяти методам Ozon так, чтобы адаптер WMS мог пройти цепочку: список неотгруженных → детали → подтверждение сборки (`ship`) → задание на этикетку → получение этикетки. Это «испытательный стенд», а не копия Ozon.

## Что прочитать
- `apps/emulator/CLAUDE.md` и `docs/context/16-emulator.md` (§16.1–16.3, §16.8, §16.9) — границы и правила против разрастания.
- `docs/context/14-15-integrations.md §14.2` — авторизация и общий вид запроса Ozon.
- `docs/api-refs/ozon/posting-fbs-unfulfilled-list.md`, `posting-fbs-get.md`, `posting-fbs-ship.md`, `posting-fbs-package-label-create.md`, `posting-fbs-package-label-get.md` — **единственный** источник путей и полей. Выжимки готовит фаза 1; их нет — код не пишется, вопрос в отчёт.
- `docs/context/06-invariants.md`.
- `apps/api/src/integrations/marketplace-adapter.port.ts` и `packages/shared/src/marketplace/` — только чтение, чтобы понимать потребителя (не импортировать).
- `docs/context/08-barcodes-printing.md §8.2, §8.4` — про этикетки и Code128.

## Утверждённый контракт
Не применимо к `packages/shared` (не используется). Структура внутри `apps/emulator/src`:
- `core/` — модель и логика, без знания об Ozon: `MpOrder` (внутренний id, номер отправления, склад, cut-off, строки `offer_id` + `quantity` + название/цена по необходимости выжимки, статус), статусы ядра — константа в одном файле и только `NEW`, `PACKED`, `CANCELLED` (остальные статусы из `16-emulator.md §16.2` — v2), `Label`/задание на этикетку, in-memory хранилище, функции `createOrder`, `packOrder` (идемпотентно: повтор `PACKED` — не ошибка), `requestLabel`, `getLabelTask`, `reset`. Единая функция `now()` для времени, возвращающая UTC.
- `facades/ozon/` — маршруты Fastify, DTO и валидация запросов (по выжимкам), маппинг статусов ядра в статусы Ozon (`NEW` → `awaiting_packaging`, `PACKED` → `awaiting_deliver`, `CANCELLED` → `cancelled`; подтвердить по выжимкам), формат ошибок Ozon. **Логики в фасаде нет** — только маппинг и вызовы ядра (правило 2).
- `admin/` — `POST /admin/reset`, `POST /admin/orders` (ручное создание заказа: склад, строки `offer_id`/`quantity`, cut-off; номер отправления выдаётся эмулятором в формате, соответствующем выжимке), `GET /admin/state`.
- `labels/` — генерация PDF этикетки (pdf-lib + bwip-js, Code128 для уникального ШК грузоместа), раздача файла по `GET /files/labels/{taskId}.pdf`.
- `app.ts` (сборка Fastify без listen — для тестов через `inject`) и `main.ts` (запуск, порт из env).
- Авторизация: проверяются непустые заголовки `Client-Id` и `Api-Key` на методах Ozon (`16-emulator.md §16.1`); иначе — ответ ошибки по выжимке/401. Значения не логируются.
- Этикетка в v0: задание создаётся и сразу `completed` (без отложенных состояний, SimClock вне объёма); для отправления не в `awaiting_deliver` — статус `error` (или ответ об ошибке) строго по выжимке. Одно задание = одна этикетка на отправление (по выжимке; если Ozon-логика «по грузоместам» отличается — следовать выжимке).
- Оформление этикетки (INV-13): крупная пометка «ЭМУЛЯТОР — НЕ ДЛЯ ОТПРАВКИ», название «Ozon-like», ШК, номер отправления/места; без логотипов и фирменного стиля. Размер по умолчанию 120×75 мм.

## Разрешённые пути
- `apps/emulator/**` (включая `package.json`, `tsconfig.json`, `src/**`, `README.md` с запуском и примерами curl).
- `fixtures/**` — только если нужен вымышленный пример заказа для admin API (необязательно).
- Правка `pnpm-lock.yaml` через `pnpm install` — допустима; корневые `package.json`/`pnpm-workspace.yaml` не менять (при необходимости — запрос в отчёт).

## Запрещённые пути
- `apps/api/**`, `packages/shared/**`, `apps/web/**`, `apps/tsd/**`, `docs/**`, `.claude/**`, `CLAUDE.md`.
- `packages/order-stream/**`, `packages/gs1/**`, `packages/simulator/**` — не нужны в v0.
- Тестовые файлы (`*.test.ts`) — зона `test-writer` (фаза 5); воркер может оставить только smoke-проверку запуска вручную и описать её в отчёте.

## Вне объёма
- Генератор заказов, SimClock, `/admin/tick`, `/admin/scenario`, хаос-режим, лимиты и 429.
- Отгрузки/акты (`carriage`, `act`), остатки (`/v2/products/stocks`), склады, `/v1/roles`, отмена (`POST /admin/events/cancel`), `v4/posting/fbs/list`, `ship/package`, коды маркировки, пагинация сверх того, что требует выжимка для `unfulfilled/list`.
- WB и Яндекс Маркет.
- Несколько кабинетов/продавцов, БД, UI, Swagger UI, любая реальная авторизация.
- Любой эндпоинт, которого нет в таблице чек-листа.

## Критерии приёмки
- [ ] `pnpm --filter @openwms/emulator typecheck` проходит (strict, без `any`).
- [ ] Эмулятор стартует (`pnpm --filter @openwms/emulator start` или `dev`); после `POST /admin/orders` заказ виден в `POST /v4/posting/fbs/unfulfilled/list` в статусе `awaiting_packaging`, находится через `POST /v3/posting/fbs/get`.
- [ ] `POST /v4/posting/fbs/ship` переводит отправление в `awaiting_deliver`; повтор — не ошибка (идемпотентность по выжимке).
- [ ] `package-label/create` → `package-label/get` возвращают `completed` и `file_url`; по ссылке скачивается PDF с пометкой INV-13 и Code128.
- [ ] `POST /admin/reset` очищает состояние.
- [ ] Формы запросов и ответов точно соответствуют выжимкам (имена полей, обязательность, enum); ничего из памяти.
- [ ] Логики нет в `facades/` (только маппинг); статусы Ozon-литералами только в `facades/ozon/`.
- [ ] Размер кода ≈ до 800–1000 строк без тестов (бюджет `16-emulator.md §16.9`).
- [ ] В отчёте — ручной прогон цепочки (команды curl и фрагменты ответов).

## Инварианты под риском
- INV-13 — этикетка без логотипов, с обязательной пометкой и «Ozon-like».
- INV-17 — в фикстурах и примерах только вымышленные данные; ключи в логи не пишутся.
- INV-02 — время только через `now()` ядра.
- INV-12 — статусы ядра в одном месте, статусы Ozon — в фасаде.

## Что вернуть
Отчёт по `docs/agents/REPORT_TEMPLATE.md`, включая «Решения для ADR» (форма ядра vs фасад; отказ от зависимости на `@openwms/shared`; формат этикетки) и раздел «Запросы к другим зонам».

---

# 002-C. Контрактные тесты эмулятора — test-writer

- Задача: 002-emulator-v0-ozon
- Воркер: test-writer
- Фаза: 5 (на ветке `task/002-emulator-v0-ozon` после слияния)
- Приоритет по MoSCoW: MUST

## Цель
Тесты эмулятора через `app.inject` без сети: сквозная цепочка, идемпотентность `ship`, ошибки, соответствие ответов выжимкам и (если снимок есть локально) схемам `docs/api-refs/_specs/ozon/swagger.json`.

## Что прочитать
- `apps/emulator/CLAUDE.md`, `docs/context/16-emulator.md §16.9` (правило 6).
- `docs/api-refs/ozon/posting-fbs-*.md` (пять файлов).
- Код `apps/emulator/src/**` (только чтение).
- `docs/context/06-invariants.md`.

## Утверждённый контракт
Публичная поверхность — только HTTP-эндпоинты из чек-листа выше и `buildApp()`/аналог из `apps/emulator/src/app.ts`.

## Разрешённые пути
- `apps/emulator/test/**` (в т. ч. `test/fixtures/ozon-spec-cut.json` и скрипт `test/scripts/cut-ozon-spec.mjs`), `apps/emulator/**/*.test.ts`, при необходимости `apps/emulator/vitest.config.ts` и devDependencies в `apps/emulator/package.json` (только для тестов).

## Запрещённые пути
- Прикладной код `apps/emulator/src/**` (недостатки — в отчёт), всё вне `apps/emulator`.

## Вне объёма
- Testcontainers (БД нет), нагрузка, тесты WMS/адаптера.

## Критерии приёмки
- [ ] Сценарий: создать заказ → list → get → ship → label create → label get → скачать PDF (проверка заголовка `%PDF`, ненулевого размера).
- [ ] `ship` повторно — без ошибки и без смены состояния; этикетка для заказа в `awaiting_packaging` — ошибка/`error` по выжимке; пустые `Client-Id`/`Api-Key` — отказ; `admin/reset` очищает.
- [ ] Скриптом `test/scripts/cut-ozon-spec.mjs` из локального `docs/api-refs/_specs/ozon/swagger.json` вырезаны **только** пять путей v0 и транзитивно достижимые `$ref`-схемы в `test/fixtures/ozon-spec-cut.json` (файл коммитится; решение автора). Тесты валидируют запросы/ответы эмулятора по этой вырезке и работают без исходного снимка. В отчёте указать размер вырезки и хэш исходного снимка.
- [ ] `pnpm --filter @openwms/emulator test` проходит.

## Инварианты под риском
- INV-13 — проверка, что текст пометки попал в PDF (хотя бы по наличию в потоке/метаданным; способ — на усмотрение воркера, описать в отчёте).
- INV-17 — тестовые данные вымышленные.

## Что вернуть
Отчёт по `docs/agents/REPORT_TEMPLATE.md`.

---

# Отчёты и итоги (сводка оркестратора)

## Отчёт: api-researcher — 002-A
Созданы пять выжимок `docs/api-refs/ozon/posting-fbs-{unfulfilled-list,get,ship,package-label-create,package-label-get}.md` по снимку (дата сверки 2026-11-05, сеть не использовалась). Все пять методов актуальны; отключение с 02.11.2026 затрагивает только старые версии методов этикеток. Не подтверждено источником: идемпотентность повторного `ship`, реакция `create` на отправление не в `awaiting_deliver`, число заданий на отправление, авторизация для `file_url`, rate limit, формат `cursor`, коды ошибок `ship`. В формальной схеме снимка есть ошибки типов (учтены в тестах). Закоммичено в `main` (228fad4).

## Отчёт: emulator-worker — 002-B
Коммит 290af2c (`apps/emulator`, 729 строк в `src`). Ядро `core/` (NEW/PACKED/CANCELLED, фабрика `createCore()`, время только через `clock.ts`), фасад `facades/ozon/` (схемы, маппинг, ошибки), `admin/`, `labels/` (pdf-lib + bwip-js, DejaVu Sans Bold), `app.ts`, `main.ts`. Эндпоинты ровно по чек-листу. Ручной прогон цепочки выполнен: list → get → create до ship (400) → ship (повтор не ошибка) → label create/get (`completed`, `file_url`) → GET PDF (`%PDF-1.7`, 10584 байт) → reset. `@openwms/shared` не импортируется. В README — 11 допущений стенда (7 из брифа + 4 добавлены воркером).
Решения для ADR: граница ядро/фасад; независимость от `@openwms/shared`; формат этикетки (PDF по запросу, не на диске); допущения стенда; валидация без приведения типов.

## Отчёт: test-writer — 002-C
Коммит dfea6e3, 84 теста в 4 файлах, зелёные. Вырезка `test/fixtures/ozon-spec-cut.json`: 118 126 байт, 80 схем, SHA-256 снимка `dee16cf0…5647` (совпадает с `SOURCES.md`). Ответы валидируются строго, запросы мягко; в памяти чинятся 8 ошибок формальной схемы снимка. INV-13 проверяется по метаданным PDF (Title/Subject), размеру страницы и наличию растровой картинки; видимый текст и декодирование Code128 не проверяются. Условия использования спецификации Ozon не проверены — коммит вырезки по решению автора.

## Вердикт reviewer: WARN (BLOCKER нет)
OK: INV-02, 04, 05, 10, 12, 13, 16, 17; эндпоинты ровно из чек-листа; поля против выжимок; файлы только в зоне; контракт не тронут; typecheck и 84 теста перезапущены ревьюером.
WARN:
1. Проверка ключей в `preHandler` идёт после валидации тела: без ключей и с невалидным телом приходит 400 вместо 403 (`facades/ozon/routes.ts:28`). Исправление — хук `onRequest` + тест.
2. В README 11 допущений при 7 в брифе; `limit` по умолчанию 100 нигде не записан; тест ссылается на «допущение 9». Нужно утверждение автора и ADR.
3. Фильтры `delivering_date_*`, `delivery_method_ids`, `provider_ids`, `last_changed_status_date`, `with.*` молча игнорируются (README п.9).
4. `--passWithNoTests` в `apps/emulator/package.json` скрывает случайное удаление тестов.
5. Мелочи: любой 4xx Fastify → 400; `any` в `test/helpers.ts`; ветка `packOrder` для `CANCELLED` не покрыта HTTP-тестом.
Статус: ветка `task/002-emulator-v0-ozon`, не слита в `main`.
