# ozon: Собрать заказ, версия 4 (`/v4/posting/fbs/ship`)

- Источник: `docs/api-refs/_specs/ozon/swagger.json`, путь `/v4/posting/fbs/ship` (operationId `PostingAPI_ShipFbsPostingV4`, строка 13445); схемы `components.schemas`: `fbsv4FbsPostingShipV4Request`, `FbsPostingShipV4RequestPackage`, `FbsPostingShipV4RequestPackageProduct`, `FbsPostingShipV4RequestWith`, `fbsv4FbsPostingShipV4Response`, `FbsPostingShipV4ResponseShipAdditionalData`, `fbsv4PostingProductDetailWithoutDimensions`, `rpcStatus`, `protobufAny`. Страница: https://docs.ozon.ru/api/seller/ (сеть не использовалась).
- Тип источника: снимок официальной спецификации (хэш — `docs/api-refs/_specs/SOURCES.md`)
- Дата сверки: 2026-11-05
- Версия метода: v4
- Статус метода: актуален (в снимке нет `deprecated` и предупреждений об отключении; предупреждение в описании — только про то, что код 200 не гарантирует успешную сборку, см. «Особенности»).
- Кто использует: адаптер Ozon — `confirmAssembly`; эмулятор — `POST /v4/posting/fbs/ship`

## Назначение
«Делит заказ на отправления и переводит его в статус `awaiting_deliver`» (описание метода). Каждый элемент `packages` — одно отправление, на которое делится заказ.

## Запрос
- HTTP-метод и путь: `POST /v4/posting/fbs/ship`
- Заголовки / авторизация: обязательные `Client-Id` (string) и `Api-Key` (string). Тело `application/json`, обязательно.
- Тело:

| Поле | Тип | Обязательно | Описание |
|---|---|---|---|
| `posting_number` | string | да | Номер отправления |
| `packages` | array of Package | да | Список упаковок. Каждая упаковка содержит список отправлений, на которые делится заказ |
| `packages[].products` | array of Product | да (внутри пакета) | Список товаров в отправлении |
| `packages[].products[].product_id` | integer int64 | да | Идентификатор товара в системе Ozon — SKU (в примерах описания метода — число, не `offer_id`) |
| `packages[].products[].quantity` | integer int32 | да | Количество экземпляров |
| `with` | object | нет | Дополнительная информация |
| `with.additional_data` | boolean | нет | Чтобы получить дополнительную информацию, передать `true` |

Из описания метода: разделить заказ нужно, если товары не помещаются в одну упаковку или их нельзя сложить в одну упаковку; для разделения передаётся несколько объектов в `packages`. Пример «разделять не нужно» — один пакет с одним товаром `quantity: 2`; пример «разделить» — два пакета по `quantity: 1`. Данные по экземплярам вносятся методом `/v6/fbs/posting/product/exemplar/set`.

Пример запроса (вымышленные значения):

```json
{
  "posting_number": "10000001-0001-1",
  "packages": [ { "products": [ { "product_id": 1000000001, "quantity": 2 } ] } ],
  "with": { "additional_data": true }
}
```

## Ответ
- Успешный: `200`, `application/json`, схема `fbsv4FbsPostingShipV4Response` (поля не `required`):

| Поле | Тип | Описание |
|---|---|---|
| `result` | array of string | Результат сборки отправлений (в примере — массив номеров отправлений, напр. `["99991111-0001-1"]`; в схеме `type: array` явно не указан, есть `items: string`) |
| `additional_data` | array | Дополнительная информация об отправлениях |
| `additional_data[].posting_number` | string | Номер отправления |
| `additional_data[].products` | array | Список товаров в отправлении |
| `additional_data[].products[].mandatory_mark` | array of string | Обязательная маркировка «Честный ЗНАК» |
| `additional_data[].products[].name` | string | Название товара |
| `additional_data[].products[].offer_id` | string | Идентификатор товара в системе продавца — артикул |
| `additional_data[].products[].price` | string | Цена |
| `additional_data[].products[].quantity` | integer int32 | Количество товара в отправлении |
| `additional_data[].products[].sku` | integer int64 | SKU |
| `additional_data[].products[].currency_code` | string | `RUB`, `BYN`, `KZT`, `EUR`, `USD`, `CNY` |

Пример ответа (вымышленные значения):

```json
{
  "result": ["10000001-0001-1"],
  "additional_data": [
    { "posting_number": "10000001-0001-1",
      "products": [ { "offer_id": "TEST-SKU-001", "name": "Тестовый товар", "sku": 1000000001, "quantity": 2, "price": "100", "currency_code": "RUB", "mandatory_mark": [] } ] }
  ]
}
```

## Ошибки
Ответ `default` («Ошибка») со схемой `rpcStatus`: `code` (int32, «Код ошибки»), `message` (string, «Описание ошибки»), `details[]` (`typeUrl` string, `value` string byte). Конкретные HTTP-коды (400/403/404/409/500) для этого метода в снимке не перечислены — только `default`.

| Код / признак | Когда | Что делать клиенту |
|---|---|---|
| `default` / `rpcStatus` | Ошибка (причины в снимке не описаны) | — |
| 200 при неудачной сборке | «Ответ с кодом 200 не гарантирует успешную сборку»; `result.substatus = ship_failed` | Проверить состояние через `/v3/posting/fbs/get`; при `ship_failed` повторить сборку |

## Лимиты и особенности
- Предупреждение из описания (дословно по смыслу): код 200 не гарантирует успешную сборку; для проверки — `/v3/posting/fbs/get`; при `substatus = ship_failed` — повторить сборку заказа.
- Статус после успешной сборки: `awaiting_deliver` (из описания метода). Предшествующий статус в источнике для этого метода прямо не назван; в `/v3/posting/fbs/get` и `/v4/posting/fbs/unfulfilled/list` в примерах `awaiting_packaging` («ожидает упаковки») связан с действиями `ship`/`ship_async`; в описании `/v4/posting/fbs/ship/package` (другой метод, вне объёма) сказано: «По умолчанию статус созданных отправлений `awaiting_packaging` — ожидает сборки».
- Разделение заказа: при нескольких элементах `packages` создаются несколько отправлений; их номера описаны полем `result` (формат номеров новых отправлений в источнике не описан).
- Идемпотентность повторного вызова для уже собранного отправления в снимке не описана. Единственное описанное «повторение» — повторить сборку при `ship_failed`.
- Лимиты запросов в снимке не указаны.

## Не подтверждено источником
- Поведение повторного `ship` для отправления, уже находящегося в `awaiting_deliver` (ошибка или повтор успеха), код и текст ошибки — в снимке нет. Вопрос автору в отчёте: для эмулятора принято решение брифа «повтор — не ошибка», оно не подтверждено источником.
- Поведение при несовпадении состава `packages` с составом отправления (недосбор/перебор) — не описано.
- Поведение при отправлении не в `awaiting_packaging` (например, `cancelled`) — не описано.
- Расхождение внутри снимка: предупреждение описания говорит о поле `result.substatus = ship_failed`, а схема ответа этого метода имеет `result` как массив строк, без `substatus`. Подстатус виден через `/v3/posting/fbs/get`.
- Поле `product_id` в запросе описано как «SKU» (идентификатор Ozon), а не `offer_id`; как соотносится с `offer_id` из заказа — через `sku` в `products[]` ответов `get`/`unfulfilled/list`.
- Обязательность внутри схемы: `packages` и `posting_number` — required; для `with.additional_data` значения по умолчанию не описаны.
- Страница https://docs.ozon.ru/api/seller/ не запрашивалась.
