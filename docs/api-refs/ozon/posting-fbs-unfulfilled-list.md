# ozon: Получить список необработанных отправлений (`/v4/posting/fbs/unfulfilled/list`)

- Источник: `docs/api-refs/_specs/ozon/swagger.json`, путь `/v4/posting/fbs/unfulfilled/list` (operationId `PostingFbsUnfulfilledList`, строка 17714); схемы `components.schemas`: `posting.v4.PostingFbsUnfulfilledListRequest` (+ `.Filter`, `.Filter.LastChangedStatusDate`, `.SortDir.Enum`, `.With`), `posting.v4.PostingFbsUnfulfilledListResponse` (+ `.Postings` и вложенные), `money.postingMoney`, `money.Money.Current_tariff_charge`, `money.Money.Current_tariff_min_charge`, `money.Money.Next_tariff_charge`, `money.Money.Next_tariff_min_charge`, `rpcStatus`, `protobufAny`; параметры `components.parameters.Client-Id`, `Api-Key`. Страница документации: https://docs.ozon.ru/api/seller/ (сеть не использовалась).
- Тип источника: снимок официальной спецификации (хэш — `docs/api-refs/_specs/SOURCES.md`)
- Дата сверки: 2026-11-05
- Версия метода: v4
- Статус метода: актуален (в снимке нет `deprecated` и предупреждений об отключении). Предыдущая версия `/v3/posting/fbs/unfulfilled/list` помечена `deprecated: true`, «С 31 августа 2026 года метод будет отключён. Переключитесь на /v4/posting/fbs/unfulfilled/list» — на дату сверки она отключена, использовать только v4.
- Кто использует: адаптер Ozon — `fetchOrders`; эмулятор — `POST /v4/posting/fbs/unfulfilled/list`

## Назначение
Возвращает список необработанных отправлений за указанный период времени — он должен быть не больше одного года (текст `description` метода).

## Запрос
- HTTP-метод и путь: `POST /v4/posting/fbs/unfulfilled/list`
- Базовый адрес в снимке: `//api-seller.ozon.ru` (схема в снимке не указана).
- Заголовки / авторизация: обязательные заголовки `Client-Id` (string, «Идентификатор клиента») и `Api-Key` (string, «API-ключ»). Тело — `application/json`, обязательно (`required: true`).
- Тело (все поля в схеме не помечены `required`):

| Поле | Тип | Обязательно | Описание |
|---|---|---|---|
| `cursor` | string | нет (в схеме не required) | Указатель для выборки следующих данных. В примере запроса — пустая строка `""` |
| `filter` | object | нет | Фильтр запроса (ниже) |
| `limit` | integer int64, min 1, max 100 | нет | Количество значений в ответе |
| `sort_dir` | string enum `ASC`, `DESC` | нет | Направление сортировки: `ASC` — по возрастанию, `DESC` — по убыванию |
| `translit` | boolean | нет | `true`, чтобы включить транслитерацию адреса из кириллицы в латиницу |
| `with` | object | нет | Дополнительные поля в ответ (ниже) |

`filter` — текст схемы: «Используйте фильтр по времени сборки — `cutoff` или по дате передачи отправления в доставку — `delivering_date`. Если использовать их вместе, в ответе вернётся ошибка. Чтобы использовать фильтр по времени сборки, заполните поля `cutoff_from` и `cutoff_to`. Чтобы использовать фильтр по дате передачи отправления в доставку, заполните поля `delivering_date_from` и `delivering_date_to`.»

| Поле `filter.*` | Тип | Описание |
|---|---|---|
| `cutoff_from` | string date-time (pattern в схеме: ` YYYY-MM-DDThh:mm:ss.mcsZ`) | Время, до которого продавцу нужно собрать заказ. Начало периода |
| `cutoff_to` | string date-time (тот же pattern) | Время, до которого продавцу нужно собрать заказ. Конец периода |
| `delivering_date_from` | string date-time | Минимальная дата передачи отправления в доставку |
| `delivering_date_to` | string date-time | Максимальная дата передачи отправления в доставку |
| `delivery_method_ids` | array of string (format int64), maxItems 1000 | Идентификатор способа доставки (получить: `/v1/delivery-method/list`) |
| `last_changed_status_date` | object `{from, to}`, оба string date-time | Период, в который последний раз изменялся статус отправления («Дата начала периода» / «Дата окончания периода») |
| `provider_ids` | array of string (int64), maxItems 1000 | Идентификатор службы доставки (получить: `/v1/delivery-method/list`) |
| `statuses` | array of string | Статус отправления (список значений ниже) |
| `warehouse_ids` | array of string (int64), maxItems 1000 | Идентификатор склада (получить: `/v1/warehouse/list`) |

Значения `filter.statuses` (описание поля): `acceptance_in_progress` — идёт приёмка; `awaiting_approve` — ожидает подтверждения; `awaiting_packaging` — ожидает упаковки; `awaiting_registration` — ожидает регистрации; `awaiting_deliver` — ожидает отгрузки; `arbitration` — арбитраж; `client_arbitration` — клиентский арбитраж доставки; `delivering` — доставляется; `driver_pickup` — у водителя; `not_accepted` — не принято на сортировочном центре. (Значения `cancelled` в списке фильтра нет, хотя в описании метода среди «возможных статусов» оно есть.)

| Поле `with.*` | Тип | Описание |
|---|---|---|
| `analytics_data` | boolean | `true`, чтобы добавить в ответ данные аналитики |
| `barcodes` | boolean | `true`, чтобы добавить штрихкоды отправления |
| `financial_data` | boolean | `true`, чтобы добавить финансовые данные |
| `legal_info` | boolean | `true`, чтобы добавить юридическую информацию |

Пример запроса (структура из примера снимка, значения вымышленные):

```json
{
  "sort_dir": "ASC",
  "limit": 100,
  "filter": {
    "cutoff_from": "2026-01-01T00:00:00.000Z",
    "cutoff_to": "2026-01-02T00:00:00.000Z",
    "statuses": ["awaiting_packaging"],
    "warehouse_ids": ["1000000001"]
  },
  "cursor": "",
  "with": { "barcodes": true, "analytics_data": false, "financial_data": false, "legal_info": false }
}
```

## Ответ
- Успешный: `200`, `application/json`, схема `posting.v4.PostingFbsUnfulfilledListResponse` (все поля — не required).

| Поле | Тип | Описание |
|---|---|---|
| `count` | integer int64 | Количество отправлений в ответе |
| `cursor` | string | Указатель для выборки следующих данных |
| `has_next` | boolean | `true`, если в ответе вернулись не все отправления |
| `postings` | array of Posting | Список отправлений |

`postings[]` (`…Response.Postings`):

| Поле | Тип | Описание |
|---|---|---|
| `addressee` | object | Контактные данные получателя: `name` (string) — имя получателя |
| `analytics_data` | object | Данные аналитики (состав ниже) |
| `available_actions` | array of string | Доступные действия: `arbitration`, `awaiting_delivery`, `can_create_chat`, `cancel`, `click_track_number`, `customer_phone_available`, `has_weight_products`, `hide_region_and_city`, `invoice_get`, `invoice_send`, `invoice_update`, `label_download_big`, `label_download_small`, `label_download`, `non_int_delivered`, `non_int_delivering`, `non_int_last_mile`, `product_cancel`, `set_cutoff`, `set_timeslot`, `set_track_number`, `ship_async_in_process` («отправление собирается»), `ship_async_retry` («собрать повторно после ошибки сборки»), `ship_async`, `ship_with_additional_info`, `ship`, `update_cis` (по описаниям в схеме) |
| `barcodes` | object | Штрихкоды: `lower_barcode` (string) — нижний штрихкод на маркировке; `upper_barcode` (string) — верхний |
| `cancellation` | object | Информация об отмене (ниже) |
| `customer` | object | Информация о покупателе (ниже) |
| `container` | object | Информация о грузоместе: `cargo_type` enum `BOX`/`PALLET` (default `BOX`), `container_date` string (дата создания грузоместа в часовом поясе склада), `container_id` int64, `container_number` int32 (порядковый номер) |
| `container_sort_type` | string | Тип сортировки грузоместа: `SORT` — сортируемый; `NON-SORT` — несортируемый |
| `delivering_date` | string date-time | Дата передачи отправления в доставку |
| `delivery_method` | object | Способ доставки: `id` int64, `name`, `tpl_provider`, `tpl_provider_id` int64, `warehouse` (название склада), `warehouse_id` int64 |
| `delivery_schema` | string | Схема доставки: `SDS`, `FBO`, `FBS`, `Crossborder` |
| `destination_place_id` | integer int64 | Идентификатор места назначения |
| `destination_place_name` | string | Название места назначения |
| `external_order` | object | Заказ с внешней платформы: `is_external` boolean, `platform_name` string |
| `financial_data` | object | Стоимость, скидки, выплата, комиссия (ниже) |
| `in_process_at` | string date-time | Дата и время начала обработки отправления |
| `integration_type_flow` | string | Процесс обработки: `ozon`, `aggregator`, `non_integrated`, `3pl_tracking`, `hybrid`, `hybrid_aggregator`, `hybrid_non_integrated`, `hybrid_3pl_tracking`, `click_and_collect` |
| `is_click_and_collect` | boolean | Доставка методом «Самовывоз из магазина» |
| `is_express` | boolean | Использовалась быстрая доставка Ozon Express |
| `is_multibox` | boolean | В отправлении есть многокоробочный товар; `true` — до сборки передать количество коробок через `/v3/posting/multiboxqty/set` |
| `is_presortable` | boolean | `true`, если товар пересорт |
| `legal_info` | object | `company_name`, `inn`, `kpp` (все string) |
| `multi_box_qty` | integer int32 | Количество коробок, в которые упакован товар |
| `optional` | object | `products_with_possible_mandatory_mark` — array of string (int64): товары с возможной маркировкой |
| `order_id` | integer int64 | Идентификатор заказа, к которому относится отправление |
| `order_number` | string | Номер заказа |
| `parent_posting_number` | string | Номер родительского отправления, в результате разделения которого появилось текущее |
| `pickup_code_verified_at` | string date-time | Дата и время успешной валидации кода курьера |
| `posting_number` | string | Номер отправления |
| `products` | array | Список товаров в отправлении (ниже) |
| `prr_option` | string | Код услуги погрузочно-разгрузочных работ: `lift`, `stairs`, `none`, `delivery_default` (для КГТ-отправлений) |
| `quantum_id` | integer int64 | Идентификатор эконом-товара |
| `require_blr_traceable_attrs` | boolean | `true`, если нужно заполнить атрибуты отслеживаемости |
| `requirements` | object | Товары, для которых нужна доп. информация (ниже) |
| `scanit` | string | Штрихкод ScanIt товара |
| `shipment_date` | string date-time | Дата и время, до которой нужно собрать отправление (рекомендованное время отгрузки). После этого начинает применяться новый тариф (поле `tariffication`) |
| `shipment_date_without_delay` | string date-time | Дата и время отгрузки без просрочки |
| `sorting_center` | object | `code`, `name` (string). Для `integration_type_flow = hybrid_3pl_tracking`; `null` — информацию получить не удалось |
| `status` | string | Статус отправления (enum в схеме не задан; значения ниже) |
| `substatus` | string | Подстатус (значения ниже) |
| `tariffication` | object | Тарификация (ниже) |
| `tariffication_steps` | array | Этапы тарификации: `min_charge` {amount string, currency string}, `tariff_charge` {amount, currency}, `tariff_deadline_at` date-time, `tariff_rate` number double, `tariff_type` string |
| `tpl_integration_type` | string | Тип интеграции со службой доставки: `ozon`, `3pl_tracking`, `non_integrated`, `aggregator`, `hybryd` (написание как в снимке) |
| `tracking_number` | string | Трек-номер отправления |
| `volume_weight` | number double | Объёмный вес товара |

`status` (значения из описания поля): `acceptance_in_progress` — идёт приёмка; `arbitration` — арбитраж; `awaiting_approve` — ожидает подтверждения; `awaiting_deliver` — ожидает отгрузки; `awaiting_packaging` — ожидает упаковки; `awaiting_registration` — ожидает регистрации; `awaiting_verification` — создано; `cancelled` — отменено; `cancelled_from_split_pending` — отменено из-за разделения отправления; `client_arbitration` — клиентский арбитраж доставки; `delivering` — доставляется; `driver_pickup` — у водителя; `not_accepted` — не принято на сортировочном центре.

`substatus` (значения из описания поля): `posting_acceptance_in_progress`, `posting_in_arbitration`, `posting_created`, `posting_in_carriage`, `posting_not_in_carriage`, `posting_registered`, `posting_transferring_to_delivery` (если `status=awaiting_deliver` — передаётся в доставку; если `status=awaiting_registration` — передаётся курьеру), `posting_awaiting_passport_data`, `posting_awaiting_registration`, `posting_registration_error`, `posting_split_pending`, `posting_canceled`, `posting_in_client_arbitration`, `posting_delivered`, `posting_received`, `posting_conditionally_delivered`, `posting_in_courier_service`, `posting_in_pickup_point`, `posting_on_way_to_city`, `posting_on_way_to_pickup_point`, `posting_returned_to_warehouse`, `posting_transferred_to_courier_service`, `posting_driver_pick_up`, `posting_not_in_sort_center`, `ship_failed` — сборка не удалась.

`postings[].products[]`:

| Поле | Тип | Описание |
|---|---|---|
| `imei` | array of string | Список IMEI |
| `is_blr_traceable` | boolean | Товар отслеживаемый |
| `is_marketplace_buyout` | boolean | Ozon выкупил товар |
| `name` | string | Название товара |
| `offer_id` | string | Идентификатор товара в системе продавца — артикул |
| `price` | object `money.postingMoney` | `amount` (string), `currency` (string) |
| `product_color` | string | Цвет товара |
| `quantity` | integer int32 | Количество товара в отправлении |
| `sku` | integer int64 | Идентификатор товара в системе Ozon — SKU |
| `weight` | number double | Вес товара в упаковке |

`postings[].cancellation`: `affect_cancellation_rating` boolean; `cancel_reason` string; `cancel_reason_id` int64; `cancellation_initiator` string (`Продавец`, `Клиент`, `Покупатель`, `Ozon`, `Система`, `Служба доставки`); `cancellation_type` string (`seller`, `client`/`customer`, `ozon`, `system`, `delivery`); `cancelled_after_ship` boolean.

`postings[].customer`: `address` {`address_tail`, `city`, `comment`, `country`, `district` (string); `latitude`, `longitude` (double); `provider_pvz_code` (string); `pvz_code` (int64); `region`, `zip_code` (string)}, `customer_email` string, `customer_id` int64, `name` string, `phone` string (подменный контактный телефон).

`postings[].analytics_data`: `city`, `delivery_type`, `payment_type_group_name`, `region`, `tpl_provider`, `warehouse` (string); `client_delivery_date_begin`, `client_delivery_date_end`, `delivery_date_begin`, `delivery_date_end` (date-time); `is_legal`, `is_premium` (boolean); `tpl_provider_id`, `warehouse_id` (int64).

`postings[].financial_data`: `cluster_from`, `cluster_to` (string); `products[]`: `actions` (array of string), `commission` {`amount` double, `currency` string, `percent` int64}, `customer_price` {amount, currency strings}, `old_price`, `payout`, `price`, `total_discount_percent`, `total_discount_value` (double), `product_id` (int64, SKU), `quantity` (int64).

`postings[].requirements` (массивы значений string int64, SKU): `products_requiring_change_country`, `products_requiring_country`, `products_requiring_gtd`, `products_requiring_imei`, `products_requiring_jw_uin`, `products_requiring_mandatory_mark`, `products_requiring_rnpt`, `products_requiring_weight`.

`postings[].tariffication`: `current_tariff_charge` {amount, currency}, `current_tariff_min_charge` {amount, currency}, `current_tariff_rate` double, `current_tariff_type` string, `next_tariff_charge` {amount, currency}, `next_tariff_min_charge` {amount, currency}, `next_tariff_rate` double, `next_tariff_starts_at` date-time, `next_tariff_type` string.

Пример ответа (вымышленные значения, структура по схеме):

```json
{
  "has_next": false,
  "cursor": "",
  "count": 1,
  "postings": [
    {
      "posting_number": "10000001-0001-1",
      "order_id": 9000000001,
      "order_number": "10000001-0001",
      "status": "awaiting_packaging",
      "substatus": "posting_created",
      "delivery_method": { "id": 1, "name": "Тестовый способ доставки", "warehouse_id": 1000000001, "warehouse": "Тестовый склад", "tpl_provider_id": 1, "tpl_provider": "Тестовая служба" },
      "in_process_at": "2026-01-01T09:00:00Z",
      "shipment_date": "2026-01-02T09:00:00Z",
      "products": [
        { "offer_id": "TEST-SKU-001", "name": "Тестовый товар", "sku": 1000000001, "quantity": 2, "price": { "amount": "100", "currency": "RUB" } }
      ]
    }
  ]
}
```

## Ошибки
Ответы `400` («Неверный параметр»), `403` («Доступ запрещён»), `404` («Ответ не найден»), `409` («Конфликт запроса»), `500` («Внутренняя ошибка сервера») имеют схему `rpcStatus`; других кодов (например, 401) в снимке для метода нет.

`rpcStatus`: `code` (integer int32, «Код ошибки»), `message` (string, «Описание ошибки»), `details` (array of `protobufAny`: `typeUrl` string — «Тип протокола передачи данных», `value` string byte — «Значение ошибки»).

| Код / признак | Когда | Что делать клиенту |
|---|---|---|
| 400 | Неверный параметр. Из описания фильтра: одновременное использование фильтров `cutoff_*` и `delivering_date_*` вернёт ошибку | Исправить запрос |
| 403 | Доступ запрещён | Проверить `Client-Id`/`Api-Key` и права ключа (причины в снимке не описаны) |
| 404, 409, 500 | Только названия из спецификации | В снимке причины не описаны |

## Лимиты и особенности
- `limit`: 1…100. Постраничность — курсорная: `cursor` из ответа передаётся в следующий запрос; `has_next = true` — вернулись не все отправления.
- Период — не больше одного года (описание метода).
- `maxItems` 1000 для `delivery_method_ids`, `provider_ids`, `warehouse_ids`.
- Чтобы получать актуальную дату отгрузки, регулярно обновлять информацию об отправлениях или подключить пуш-уведомления (описание метода).
- Лимиты частоты запросов (rate limit) в снимке для метода не указаны.

## Не подтверждено источником
- Rate limit и поведение при его превышении — в снимке нет.
- Формат значения `cursor` — в спецификации только пример (непрозрачная строка); правила его построения не описаны.
- Обязательность полей запроса: ни одно поле не `required`; какие значения по умолчанию у `limit`, `sort_dir`, `filter` и что происходит при пустом теле/фильтре — не описано.
- Расхождение внутри снимка: `sort_dir` в примере запроса — `"asc"` (нижний регистр), а enum схемы — `ASC`/`DESC`. Для эмулятора принято считать верным enum схемы; вопрос автору в отчёте.
- Расхождение: описание метода перечисляет среди «возможных статусов» `cancelled`, но в списке `filter.statuses` его нет.
- Какие статусы возвращаются, если `filter.statuses` не задан, — не описано.
- Поле `posting_number` для «неотгруженных» в статусе `awaiting_packaging`: формат номера отправления в схеме не описан (в примерах — `NNNNNNNN-NNNN-N`).
- Страница https://docs.ozon.ru/api/seller/ не запрашивалась (сверка со страницей не проводилась).
