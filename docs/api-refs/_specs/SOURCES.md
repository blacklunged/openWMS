# Источники снимков спецификаций

Метаданные снимков в `docs/api-refs/_specs/`. Сами снимки Ozon и WB в git не входят (`.gitignore`: условия использования не проверены); снимок ЯМ — официальный открытый репозиторий под BSD-3-Clause. Выжимки в `docs/api-refs/<площадка>/` ссылаются на эти снимки и на страницы документации.

Правило: снимок — первичный источник для `api-researcher` и `emulator-worker`/`adapter-worker`; сеть — только для сверки с актуальной документацией. При обновлении снимка обновляйте эту таблицу (дата, хэш) и перепроверяйте выжимки (`docs/api-refs/README.md`).

## Ozon Seller API

- Страница документации: https://docs.ozon.ru/api/seller/
- Тип источника: официальная спецификация OpenAPI 3.0.0 («Документация Ozon Seller API», `info.version` 2.1), скачана автором со страницы документации вручную (вкладка Network в DevTools), без изменений.
- Дата получения: 2026-11-04 (по времени файла).
- Лицензия / условия использования: не проверены — в git не входит.
- Состав: 482 метода, 2307 схем; базовый адрес в спецификации `//api-seller.ozon.ru`; авторизация — параметры `Client-Id` и `Api-Key` в каждом методе.

| Файл | Байт | SHA-256 |
|---|---|---|
| `ozon/swagger.json` | 4254335 | `dee16cf001cf648e1eeb30dfd8ddaa263f5142abde8535b45ae816f0568b5647` |

## Wildberries API

- Страница документации: https://dev.wildberries.ru/en/swagger/
- Тип источника: официальные спецификации OpenAPI 3.0.x по разделам (описания на английском), скачаны автором со страницы вручную, без изменений. Имена файлов — `NN-<раздел>.yaml.yaml` (двойное расширение получено при сохранении; содержимое не менялось).
- Дата получения: 2026-11-05 (по времени файлов).
- Лицензия / условия использования: не проверены — в git не входит.
- Состав: 13 разделов, 309 методов. Для FBS-цепочки нужны `01-general` (`/ping`, `/api/v1/seller-info`), `02-items` (склады, остатки), `03-orders-fbs` (сборочные задания, поставки, стикеры, метки ЧЗ). Базовые адреса (`marketplace-api.wildberries.ru`, `content-api.wildberries.ru`, `discounts-prices-api.wildberries.ru` и варианты `-sandbox`) указаны в тексте описаний; поле `servers` пусто почти везде (заполнено только в `06`).

| Файл | Байт | SHA-256 |
|---|---|---|
| `wb/01-general.yaml.yaml` | 104844 | `6365588e9e8521bbce1e536239a04625bb5d0c78026af9c7abae4b1d0943e5b7` |
| `wb/02-items.yaml.yaml` | 394417 | `78a2dff1afcd79467fb6fbadfd83852f4a48a934433362837f76419a4bb27713` |
| `wb/03-orders-fbs.yaml.yaml` | 271402 | `30da47788b7c46ee2327b7d9aaf74252ac3c503aa895cc5dc7ced62935577e18` |
| `wb/04-orders-dbw.yaml.yaml` | 99768 | `20bff4587d40d79886b5b3ba09416dd73bc7a33a5b32a0b69d3cce466b520de0` |
| `wb/05-dbs.yaml.yaml` | 131890 | `1eae37ba7e9536ee4874c1e4cadc41c07c7a4658d21b4ddc0cfa8f75fe6d0da6` |
| `wb/06-in-store-pickup.yaml.yaml` | 112714 | `a8cf51fdce282ac4e4532d6c6f014bf89c8deec4f104a5714fd7cbf15bebd48f` |
| `wb/07-orders-fbw.yaml.yaml` | 82538 | `3c4f471a0c8c346bb1c3e67fc6bb66ab791c32a2b53531ab12d29c46cc5c62e2` |
| `wb/08-promotion.yaml.yaml` | 257298 | `de6f97f1e65c74df221749ffc9c2d08aed4b846273d0ca1f7454ff4c94a790d8` |
| `wb/09-communications.yaml.yaml` | 173607 | `100f18566dc998953c585dcc48030eeee4f977c86620cd36c20970f3d99ccea4` |
| `wb/10-rates.yaml.yaml` | 37220 | `3508ae490a687938695f0b4d697a1e75705f7117d7f185d905de4ec46aed54b0` |
| `wb/11-analytics.yaml.yaml` | 251014 | `56c7a090e9baa3699d8cd3109e140b65d6d9e626f43b08e2f2259903eeadbb8d` |
| `wb/12-reports.yaml.yaml` | 140502 | `63102c4114f73acfced61f37970948b30857b4667c8954816510c00286b04471` |
| `wb/13-finances.yaml.yaml` | 80969 | `55446334c25e5231d5a1ea2ff07e8d44d8a719d7c1dbe3ace2dec22d7fef8ddc` |

## Яндекс Маркет (Partner API)

- Источник: https://github.com/yandex-market/yandex-market-partner-api (каталог `openapi/`).
- Тип источника: официальный открытый репозиторий Яндекс Маркета, OpenAPI 3.0.3 («API Яндекс Маркета для продавцов»), корневой `openapi.yaml` + 159 файлов путей + компоненты.
- Коммит: `96f7b9b85919e38ad8d8bcbeeae958953e47e7f6` от 2026-10-29T10:03:07+03:00; склонирован автором 2026-11-05 (`git clone --depth 1`), `.git` не копировался.
- Лицензия: BSD-3-Clause, Copyright (c) 2023, Yandex Market LLC (текст — `ym/LICENSE`).
- Состав: 1086 файлов в `ym/openapi/`, 169 методов; базовый адрес `https://api.partner.market.yandex.ru`; авторизация `ApiKey` и `OAuth`.

| Что | SHA-256 |
|---|---|
| `ym/openapi/openapi.yaml` | `16157bbf948b88cd1df7abcd2073502d473e733714de3d244f37b36ac61e15ae` |
| `ym/LICENSE` | `893e570982169467e78c69a66a472438a0e81bec5038fe62a14a451bfffdffa5` |
| манифест: `find openapi -type f \| LC_ALL=C sort \| xargs sha256sum \| sha256sum` (запуск из `ym/`) | `0d471be41fe23dfc8575c57c170654adaa0480cc51a62c6f872dd613c87bd42c` |

## Результаты проверки полноты (2026-11-05)

Проверено скриптом на уровне полей запроса и ответа для методов, которые вызывает адаптер и принимает эмулятор (`docs/context/16-emulator.md §16.3`).

- Ссылки `$ref`: Ozon — 2307 схем, все разрешаются; WB — по всем разделам разрешаются; ЯМ — 2989 ссылок между файлами, битых нет.
- Описание полей: Ozon ≈ 86%, WB (раздел FBS) ≈ 94%, ЯМ — 100%.
- Для FBS-цепочки всех трёх площадок нужные методы присутствуют (список — `docs/context/14-15-integrations.md §14.2`, `§14.6`, `§14.7`).
- Спецификации описывают форму запросов и ответов, но не поведение: лимиты, асинхронность, фактические переходы статусов и содержимое PDF придётся брать из текста `description` методов и фиксировать в выжимках.
