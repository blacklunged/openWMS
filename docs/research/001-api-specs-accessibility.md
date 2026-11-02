# 001. Доступны ли агенту машиночитаемые спецификации и страницы методов API площадок
- Дата: 2026-10-23
- Бриф/вопрос: можно ли получить OpenAPI-спецификации и страницы методов Ozon Seller API, Wildberries API, Яндекс Маркет Partner API через WebFetch/WebSearch; если нет — что делать автору.
- Связанные разделы: `docs/context/14-15-integrations.md`, `docs/context/26-links.md`, `docs/api-refs/README.md`

Все проверки выполнены 2026-10-23 инструментами WebFetch/WebSearch. Обходов защиты не применялось.

## Короткий ответ
- **Яндекс Маркет** — доступно полностью: официальная OpenAPI в GitHub (BSD-3-Clause), сырые файлы читаются агентом, страницы методов на yandex.ru тоже.
- **Ozon** — прямой доступ агента не работает (`Too many redirects`, воспроизводится на 3 URL); официальный swagger-файл URL не найден. Источник — файл, сохранённый автором из браузера.
- **WB** — `dev.wildberries.ru` отвечает HTTP 498 (воспроизводится). Официальный репозиторий спецификаций не найден; читаемые YAML есть в сторонней MIT-библиотеке (слабый источник), либо автор сохраняет спецификации из браузера.
- Рекомендация: ЯМ — снимок из GitHub с фиксацией commit SHA; Ozon и WB — автор вручную сохраняет официальные файлы/страницы в `docs/api-refs/_specs/<площадка>/` (разово, ~10–20 мин на площадку), агент делает выжимки из них. Сторонние зеркала — только как подсказка и с пометкой «слабый источник».

## Таблица доступности

| Площадка | Официальная машиночитаемая спецификация | Результат WebFetch | Страницы методов | Вывод |
|---|---|---|---|---|
| Ozon | Существует (swagger.json, по данным стороннего README), прямой URL не найден | `https://docs.ozon.ru/api/seller/` — `Too many redirects (exceeded 10)`; `/api/seller/zh/` и `/api/seller/#operation/...` — то же. `https://api-seller.ozon.ru/` — HTTP 403 | Недоступны | Только ручное сохранение автором |
| WB | Официально «Swagger (OpenAPI)» (по сниппету dev.wildberries.by); прямой URL не найден | `https://dev.wildberries.ru/`, `/sandbox`, `/openapi/api-information` — HTTP 498 (тело не получено). `dev.wildberries.by/...` — 301 на `dev.wildberries.ru/` (затем 498) | Недоступны | Ручное сохранение или сторонние спецификации (слабый источник) |
| ЯМ | Да: `openapi/openapi.yaml` + `components/` + `paths/` | GitHub-страницы, `api.github.com`, `raw.githubusercontent.com` — читаются; страница метода на yandex.ru — читается | Доступны (тело, поля, пометки deprecated) | Автоматизируемо полностью |

## Варианты
| Вариант | Плюсы | Минусы | Источники |
|---|---|---|---|
| A. ЯМ: снимок из GitHub (raw-файлы) по SHA | Первичный источник, лицензия BSD-3, проверяемо (SHA/дата) | Спецификация разбита на ~160 `paths/*.yaml` + `components/`: полный клон удобнее, чем WebFetch по одному файлу | GitHub, raw |
| B. Ozon/WB: автор вручную сохраняет swagger/страницы из браузера в `_specs/` | Первичный источник, минимум риска; не обход защиты (обычный пользовательский доступ) | Ручная работа; нужно повторять при смене версий; условия использования файлов Ozon/WB не найдены | README gam6itko/ozon-seller |
| C. Ozon/WB: сторонние клиенты/зеркала (eslazarev/wildberries-sdk, MissiaL/wildberries-api, apifox-зеркала Ozon, diPhantxm/ozon-api-client) | Читаются агентом, удобный YAML (WB) | Не первичный источник; зеркала Ozon устарели (примеры 2021 г.); происхождение и актуальность не подтверждены. Годятся только как подсказка | GitHub, apifox |
| D. Только WebSearch-сниппеты | Ничего не нужно делать | Обрывочно, нельзя полно перенести поля (нарушает правило 4 `api-refs`) | — |
| E. Бесплатно получить доступ через кабинет (токены, песочница WB) | Первичный источник и реальная проверка | Нужен кабинет продавца; вне допущений проекта (нет кабинета) | PROJECT_CONTEXT §14.1 |

**Рекомендация:** A для ЯМ; B для Ozon и WB; C — только для сверки и поиска, не как источник выжимки. Для Ozon и WB в шапке `api-refs` писать реальный источник («файл, сохранённый автором из docs.ozon.ru, дата»). Снимки не обязаны быть в git, если лицензия неясна; в git достаточно выжимок и метаданных (URL, дата, SHA/хэш файла).

## Факты и источники
- Ozon: `WebFetch https://docs.ozon.ru/api/seller/` → «Too many redirects (exceeded 10)», повтор для `/zh/` и URL с якорем `#operation/...` — то же (2026-10-23).
- Ozon: `https://api-seller.ozon.ru/` → HTTP 403 Forbidden (2026-10-23).
- Ozon: README стороннего клиента утверждает, что docs.ozon.ru закрыт JS-антиботом, а `swagger.json` нужно сохранять вручную из браузера; скрипт скачивания «обычно не срабатывает» — [gam6itko/ozon-seller](https://github.com/gam6itko/ozon-seller), 2026-10-23 (слабый источник; лицензия MIT).
- Ozon: официальный OpenAPI-репозиторий на GitHub в выдаче WebSearch не найден; найдены сторонние клиенты и зеркала на apifox — [WebSearch](https://apifox.com/apidoc/docs-site/3531025/api-121998374), 2026-10-23 (слабый источник; пример в зеркале датирован 2021 г.).
- WB: `https://dev.wildberries.ru/` и `/sandbox` и `/openapi/api-information` → «HTTP 498 Unknown Status», тело не получено (2026-10-23).
- WB: `dev.wildberries.by/en/openapi/api-information` → 301 на `https://dev.wildberries.ru/` (2026-10-23). Сниппет поиска с этого домена: описание API публикуется в формате Swagger (OpenAPI) — прямую ссылку подтвердить не удалось.
- WB: [eslazarev/wildberries-sdk](https://github.com/eslazarev/wildberries-sdk) (MIT) содержит `specs/01-general.yaml … 13-finances.yaml`, в т.ч. `03-orders-fbs.yaml`; raw-файл читается (OpenAPI, prod `marketplace-api.wildberries.ru`, sandbox `marketplace-api-sandbox.wildberries.ru`, пути `/api/v3/orders/new`, `/api/v3/orders/stickers` и др.). Происхождение спецификаций автор репозитория не указывает. Слабый источник, 2026-10-23.
- WB: [MissiaL/wildberries-api](https://github.com/MissiaL/wildberries-api) по сниппету хранит JSON-снимки в `assets/openapi/` (не открывался), слабый источник.
- ЯМ: страница [yandex.ru/dev/market/partner-api/doc/ru/concepts/openapi](https://yandex.ru/dev/market/partner-api/doc/ru/concepts/openapi) читается и прямо указывает GitHub как место спецификации (2026-10-23). О лицензии/частоте обновления текст не говорит.
- ЯМ: [репозиторий](https://github.com/yandex-market/yandex-market-partner-api) — корень: `openapi/`, `CONTRIBUTING.md`, `LICENSE`, `README.md`, `README.en.md`; лицензия BSD-3-Clause, «Copyright (c) 2023, Yandex Market LLC» (2026-10-23).
- ЯМ: `openapi/` = `openapi.yaml` (19 538 байт), `components/`, `paths/` — [GitHub API](https://api.github.com/repos/yandex-market/yandex-market-partner-api/contents/openapi), 2026-10-23. Сырая ссылка: `https://raw.githubusercontent.com/yandex-market/yandex-market-partner-api/main/openapi/openapi.yaml` (читается).
- ЯМ: `openapi.yaml`: title «API Яндекс Маркета для продавцов», version `LATEST`, server `https://api.partner.market.yandex.ru`, пути заданы через `$ref: paths/<файл>.yaml`; по подсчёту WebFetch ~159 путей (ручной подсчёт модели, не проверен). Имена файлов, например `v2_campaigns_campaignId_orders_orderId_boxes.yaml`, `v2_campaigns_campaignId_offers_stocks.yaml`, `v2_campaigns_campaignId_first-mile_shipments*.yaml`; сырой файл читается (PUT `setOrderBoxLayout`, параметры и тело — `$ref` на `components/`).
- ЯМ: последний коммит `d57fa43…` от 2026-10-21T07:04:13Z, сообщение «Update 2026-10-21T07:04:12Z» — [GitHub API commits](https://api.github.com/repos/yandex-market/yandex-market-partner-api/commits?per_page=1); версия спецификации — `LATEST` (то есть привязка к дате/SHA обязательна).
- ЯМ: страница метода [getOrder](https://yandex.ru/dev/market/partner-api/doc/ru/reference/orders/getOrder) читается, показывает запрос/ответ и пометку: метод deprecated, нестабилен с 2027-01-18, отключение 2027-04-12, замена `POST v1/businesses/{businessId}/orders`. Отсюда: при выжимках учитывать статусы deprecated.
- Ограничение инструмента: WebFetch обрезает большие страницы (~100 тыс. символов за вызов, продолжение через `offset`), использует малую модель для ответа на prompt — не дословный текст. Для выжимок нужны локальные файлы, а не пересказ.

## Не найдено / не подтверждено
- Прямой URL официальной OpenAPI Ozon — не найден. Прямой URL официальной OpenAPI WB — не найден (ссылка на файлы на dev.wildberries.ru недоступна из-за 498).
- Условия использования/лицензия спецификаций Ozon и WB — не проверены (страницы недоступны).
- Официальные npm/PyPI-клиенты от самих Ozon/WB/ЯМ — не найдены (найдены только сторонние).
- Происхождение и актуальность спецификаций в eslazarev/wildberries-sdk — не подтверждены; сверка с официальным источником невозможна из-за 498.
- Точное число путей ЯМ и полный список `paths/` (листинг обрезан на 81 записи из ≥81) — не подтверждены.
- Причина 498 и «too many redirects» (антибот, блокировка по региону/клиенту, временная) — не установлена; воспроизводится 2026-10-23. Попыток обхода не делалось и не рекомендуется.

## Что это значит для проекта
- Объём: ничего не добавляется, но этап «выжимки api-refs» зависит от ручного шага автора для Ozon и WB. Ozon — MUST, поэтому это блокер для первой выжимки Ozon.
- Предлагаемый слой `docs/api-refs/_specs/`: `ym/` (снимок или ссылка + SHA `d57fa43…` на 2026-10-21; можно вынуть нужные пути), `ozon/` и `wb/` (файлы автора), `SOURCES.md` с URL, датой, SHA-256 файла, лицензией. Лицензию Ozon/WB файлов проверить перед публикацией репозитория (код будет публичным, AGPL); при сомнении снимки не коммитить, а держать локально и ссылаться только на метаданные.
- Дополнение к шапке выжимки: поле «Источник» должно различать «официальная страница», «официальный файл (сохранён автором)» и «сторонний/слабый».
- Статус WB: песочница WB требует токена из кабинета (PROJECT_CONTEXT §14.1), то есть WB остаётся SHOULD; блокер для MUST не создаёт.
- Нужен ли ADR: достаточно короткого ADR «Источники спецификаций API и фиксация версий» (по решению автора).
- Вопрос автору: вручную сохранить из браузера (а) swagger/Postman Ozon, (б) OpenAPI-файлы WB по разделам «Заказы FBS», «Общее» — в локальный каталог и сообщить пути; ЯМ агент возьмёт из GitHub сам.
