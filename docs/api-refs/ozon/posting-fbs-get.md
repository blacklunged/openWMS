# ozon: Получить информацию об отправлении по идентификатору (`/v3/posting/fbs/get`)

- Источник: `docs/api-refs/_specs/ozon/swagger.json`, путь `/v3/posting/fbs/get` (operationId `PostingAPI_GetFbsPostingV3`, строка 18783); схемы `components.schemas`: `postingv3GetFbsPostingRequest`, `postingv3FbsPostingWithParamsExamplars`, `v3GetFbsPostingResponseV3`, `v3FbsPostingDetail` и вложенные (`v3Addressee`, `v3FbsPostingAnalyticsData`, `v3Barcodes`, `v3Cancellation`, `FbsPostingDetailCourier`, `v3Customer`, `v3Address`, `v3DeliveryMethod`, `posting.v3.FbsPostingDetail.ExternalOrder`, `v3PostingFinancialData`, `PostingFinancialDataProduct`, `v2FboSinglePostingLegalInfo`, `v3FbsPostingDetailOptional`, `v3FbsPostingProductExemplarsV3`, `v3FbsPostingExemplarProductV3`, `v3FbsPostingProductExemplarInfoV3`, `v3PostingProductDetail`, `v3Dimensions`, `FbsPostingDetailPrrOption`, `v3FbsPostingDetailRelatedPostings`, `v3FbsPostingRequirementsV3`, `posting.v3.FbsPostingDetail.SortingCenter`, `v3FbsTariffication`, `posting.v4.PostingFbsListResponse.Postings.Container`, `posting.v4.PostingFbsListResponse.Postings.TarifficationStep`, `v3AdditionalDataItem`, `rpcStatus`). Страница: https://docs.ozon.ru/api/seller/ (сеть не использовалась).
- Тип источника: снимок официальной спецификации (хэш — `docs/api-refs/_specs/SOURCES.md`)
- Дата сверки: 2026-11-05
- Версия метода: v3
- Статус метода: актуален (в снимке нет `deprecated` и предупреждений об отключении). Именно на этот метод ссылается описание `/v4/posting/fbs/ship` для проверки результата сборки (`result.substatus = ship_failed`).
- Кто использует: адаптер Ozon — `fetchOrder`; эмулятор — `POST /v3/posting/fbs/get`

## Назначение
Возвращает информацию об одном отправлении по его номеру. Описание метода в снимке: «Чтобы получать актуальную дату отгрузки, регулярно обновляйте информацию об отправлениях или подключите пуш-уведомления».

## Запрос
- HTTP-метод и путь: `POST /v3/posting/fbs/get`
- Заголовки / авторизация: обязательные `Client-Id` (string) и `Api-Key` (string). Тело `application/json`, обязательно.
- Тело:

| Поле | Тип | Обязательно | Описание |
|---|---|---|---|
| `posting_number` | string | да | Идентификатор отправления |
| `with` | object | нет | Дополнительные поля, которые нужно добавить в ответ |
| `with.analytics_data` | boolean | нет | Добавить данные аналитики |
| `with.barcodes` | boolean | нет | Добавить штрихкоды отправления |
| `with.financial_data` | boolean | нет | Добавить финансовые данные |
| `with.legal_info` | boolean | нет | Добавить юридическую информацию |
| `with.product_exemplars` | boolean | нет | Добавить данные о продуктах и их экземплярах |
| `with.related_postings` | boolean | нет | Добавить номера связанных отправлений (на которые было разделено родительское отправление при сборке) |
| `with.translit` | boolean | нет | Выполнить транслитерацию возвращаемых значений |

Пример запроса:

```json
{ "posting_number": "10000001-0001-1", "with": { "analytics_data": false, "barcodes": true, "financial_data": false, "legal_info": false, "product_exemplars": false, "related_postings": false, "translit": false } }
```

## Ответ
- Успешный: `200`, `application/json`, схема `v3GetFbsPostingResponseV3`: единственное поле `result` (object `v3FbsPostingDetail`, «Информация об отправлении»). Ни одно поле не помечено `required`.

`result` (`v3FbsPostingDetail`):

| Поле | Тип | Описание |
|---|---|---|
| `additional_data` | array of `{key: string, value: string}` | Дополнительные данные (описания нет) |
| `addressee` | object | `name` — имя покупателя; `phone` — подменный телефон получателя (pattern ` +7(XXX)XXX-XX-XX`); `pin` — добавочный номер (только rFBS) |
| `analytics_data` | object | Данные аналитики: `city`, `delivery_type`, `payment_type_group_name`, `region`, `tpl_provider`, `warehouse` (string); `delivery_date_begin`, `delivery_date_end`, `client_delivery_date_begin`, `client_delivery_date_end` (date-time); `is_legal`, `is_premium` (boolean); `tpl_provider_id`, `warehouse_id` (int64) |
| `available_actions` | array of string | Доступные действия: `arbitration`, `awaiting_delivery`, `can_create_chat`, `cancel`, `click_track_number`, `customer_phone_available`, `has_weight_products`, `hide_region_and_city`, `invoice_get`, `invoice_send`, `invoice_update`, `label_download_big`, `label_download_small`, `label_download`, `non_int_delivered`, `non_int_delivering`, `non_int_last_mile`, `product_cancel`, `set_cutoff`, `set_timeslot`, `set_track_number`, `ship_async_in_process`, `ship_async_retry`, `ship_async`, `ship_with_additional_info`, `ship`, `update_cis` |
| `barcodes` | object | `lower_barcode`, `upper_barcode` (string) |
| `cancellation` | object | `affect_cancellation_rating` boolean; `cancel_reason` string; `cancel_reason_id` int64; `cancellation_initiator` string (`Продавец`, `Клиент` или `покупатель`, `Ozon`, `Система`, `Служба доставки`); `cancellation_type` string (`seller`, `client`/`customer`, `ozon`, `system`, `delivery`); `cancelled_after_ship` boolean |
| `courier` | object | Данные о курьере: `car_model`, `car_number`, `name`, `phone` (всегда пустая строка) |
| `customer` | object | `address` {`address_tail`, `city`, `comment`, `country`, `district`, `latitude` double, `longitude` double, `provider_pvz_code`, `pvz_code` int64, `region`, `zip_code`}, `customer_id` int64, `name`, `phone` (подменный) |
| `container` | object | Грузоместо: `cargo_type` enum `BOX`/`PALLET`, `container_date` string, `container_id` int64, `container_number` int32 |
| `container_sort_type` | string | `SORT` — сортируемый; `NON-SORT` — несортируемый |
| `delivering_date` | string date-time | Дата передачи отправления в доставку |
| `delivery_method` | object | `id` int64, `name`, `tpl_provider`, `tpl_provider_id` int64, `warehouse`, `warehouse_id` int64 |
| `delivery_price` | string | Стоимость доставки |
| `external_order` | object | `is_external` boolean, `platform_name` string |
| `fact_delivery_date` | string date-time | Дата фактической передачи отправления в доставку |
| `financial_data` | object | `cluster_from`, `cluster_to` (string); `products[]`: `actions` (array of string), `currency_code`, `customer_currency_code`, `commissions_currency_code` (string), `commission_amount` (double), `commission_percent` (int64), `old_price`, `payout`, `price`, `customer_price`, `total_discount_percent`, `total_discount_value` (double), `product_id` (int64, SKU), `quantity` (int64) |
| `in_process_at` | string date-time | Начало обработки отправления |
| `integration_type_flow` | string | `ozon`, `aggregator`, `non_integrated`, `3pl_tracking`, `hybrid`, `hybrid_aggregator`, `hybrid_non_integrated`, `hybrid_3pl_tracking`, `click_and_collect` |
| `is_express` | boolean | Ozon Express |
| `is_multibox` | boolean | Есть многокоробочный товар; `true` — до сборки передать количество коробок через `/v3/posting/multiboxqty/set` |
| `legal_info` | object | `company_name`, `inn`, `kpp` |
| `multi_box_qty` | integer int32 | Количество коробок |
| `optional` | object | `products_with_possible_mandatory_mark` — array of string (int64) |
| `order_id` | integer int64 | Идентификатор заказа |
| `order_number` | string | Номер заказа |
| `parent_posting_number` | string | Номер родительского отправления |
| `pickup_code_verified_at` | string date-time | Дата и время валидации кода курьера |
| `posting_number` | string | Номер отправления |
| `product_exemplars` | object | `products[]`: `sku` (int64), `exemplars[]`: `exemplar_id` int64, `mandatory_mark`, `gtd`, `is_gtd_absent` boolean, `rnpt`, `is_rnpt_absent` boolean, `weight` float, `imei` array of string. Присутствует, если в запросе `with.product_exemplars = true` |
| `products` | array | Массив товаров (ниже) |
| `provider_status` | string | Статус службы доставки |
| `prr_option` | object | `code` (`lift`, `stairs`, `none`, `delivery_default`), `price`, `currency_code`, `floor` (string) |
| `related_postings` | object | `related_posting_numbers` — список номеров связанных отправлений (в схеме `items` есть, `type: array` не указан) |
| `related_weight_postings` | array of string | Номера связанных весовых отправлений |
| `require_blr_traceable_attrs` | boolean | Нужно заполнить атрибуты прослеживаемости |
| `requirements` | object | Массивы SKU (string int64): `products_requiring_change_country`, `products_requiring_gtd`, `products_requiring_country`, `products_requiring_mandatory_mark`, `products_requiring_jw_uin`, `products_requiring_rnpt`, `products_requiring_weight`, `products_requiring_imei` |
| `scanit` | string | Штрихкод ScanIt товара |
| `shipment_date` | string date-time | Дата и время, до которой необходимо собрать отправление (рекомендованное) |
| `shipment_date_without_delay` | string date-time | Отгрузка без просрочки |
| `sorting_center` | object | `code`, `name`; для `hybrid_3pl_tracking`; `null` — информацию получить не удалось |
| `status` | string | Статус отправления (значения ниже) |
| `substatus` | string | Подстатус (значения ниже) |
| `previous_substatus` | string | Предыдущий подстатус (те же значения, кроме `ship_failed`) |
| `tpl_integration_type` | string | `ozon`, `aggregator`, `3pl_tracking`, `non_integrated` |
| `tracking_number` | string | Трек-номер отправления |
| `tariffication` | object | `current_tariff_rate` double, `current_tariff_type`, `current_tariff_charge` (string), `current_tariff_charge_currency_code`, `next_tariff_rate` double, `next_tariff_type`, `next_tariff_charge` (string), `next_tariff_starts_at` date-time, `next_tariff_charge_currency_code` |
| `tariffication_steps` | array | `min_charge` {amount, currency}, `tariff_charge` {amount, currency}, `tariff_deadline_at` date-time, `tariff_rate` double, `tariff_type` string |

`status` (значения из описания поля): `acceptance_in_progress` — идёт приёмка; `arbitration` — арбитраж; `awaiting_approve` — ожидает подтверждения; `awaiting_deliver` — ожидает отгрузки; `awaiting_packaging` — ожидает упаковки; `awaiting_registration` — ожидает регистрации; `awaiting_verification` — создано; `cancelled` — отменено; `cancelled_from_split_pending` — отменён из-за разделения отправления; `client_arbitration` — клиентский арбитраж доставки; `delivered` — доставлено; `delivering` — доставляется; `driver_pickup` — у водителя; `not_accepted` — не принят на сортировочном центре. (Enum в схеме не задан — только текст описания.)

`substatus`: `posting_acceptance_in_progress` — идёт приёмка; `posting_in_arbitration`; `posting_created` — создано; `posting_in_carriage` — в перевозке; `posting_not_in_carriage` — не добавлено в перевозку; `posting_registered`; `posting_transferring_to_delivery` (при `status=awaiting_deliver` — передаётся в доставку; при `status=awaiting_registration` — передаётся курьеру); `posting_awaiting_passport_data`; `posting_awaiting_registration`; `posting_registration_error`; `posting_split_pending` — создано; `posting_canceled`; `posting_in_client_arbitration`; `posting_delivered`; `posting_received`; `posting_conditionally_delivered`; `posting_in_courier_service`; `posting_in_pickup_point`; `posting_on_way_to_city`; `posting_on_way_to_pickup_point`; `posting_returned_to_warehouse`; `posting_transferred_to_courier_service`; `posting_driver_pick_up`; `posting_not_in_sort_center`; `ship_failed` — сборка не удалась.

`result.products[]` (`v3PostingProductDetail`):

| Поле | Тип | Описание |
|---|---|---|
| `dimensions` | object | Размеры товара: `height` (высота упаковки), `length` (длина товара), `weight` (вес товара в упаковке), `width` (ширина упаковки) — все string |
| `mandatory_mark` | array of string | Обязательная маркировка товара (`deprecated: true` в схеме) |
| `name` | string | Название |
| `offer_id` | string | Идентификатор товара в системе продавца — артикул |
| `price` | string | Цена товара с учётом скидок |
| `jw_uin` | «array of strings» (в схеме `type` задан буквально строкой `"array of strings"`) | УИН ювелирного изделия |
| `currency_code` | string | Валюта: `RUB`, `BYN`, `KZT`, `EUR`, `USD`, `CNY` |
| `is_blr_traceable` | boolean | Признак прослеживаемости товара |
| `is_marketplace_buyout` | boolean | Ozon выкупил товар |
| `quantity` | integer int32 | Количество товара |
| `sku` | integer int64 | Идентификатор товара на Ozon |
| `is_weight_needed` | boolean | Весовой товар |
| `weight_max` | number float | Максимальный вес экземпляра |
| `weight_min` | number float | Минимальный вес экземпляра |
| `has_imei` | boolean | Признак наличия IMEI |

Пример ответа (вымышленные значения; структура по схеме):

```json
{
  "result": {
    "posting_number": "10000001-0001-1",
    "order_id": 9000000001,
    "order_number": "10000001-0001",
    "status": "awaiting_packaging",
    "substatus": "posting_created",
    "delivery_method": { "id": 1, "name": "Тестовый способ доставки", "warehouse_id": 1000000001, "warehouse": "Тестовый склад", "tpl_provider_id": 1, "tpl_provider": "Тестовая служба" },
    "in_process_at": "2026-01-01T09:00:00Z",
    "shipment_date": "2026-01-02T09:00:00Z",
    "products": [
      { "offer_id": "TEST-SKU-001", "name": "Тестовый товар", "sku": 1000000001, "quantity": 2, "price": "100.0000", "currency_code": "RUB" }
    ],
    "available_actions": ["ship", "ship_async"]
  }
}
```

## Ошибки
`400` («Неверный параметр»), `403` («Доступ запрещён»), `404` («Ответ не найден»), `409` («Конфликт запроса»), `500` («Внутренняя ошибка сервера») — схема `rpcStatus`: `code` (int32), `message` (string), `details[]` (`typeUrl` string, `value` string byte).

| Код / признак | Когда | Что делать клиенту |
|---|---|---|
| 404 | «Ответ не найден» (в снимке других пояснений нет; по смыслу — отправление не найдено, но это не описано) | — |
| 400, 403, 409, 500 | Названия из спецификации | Причины в снимке не описаны |

## Лимиты и особенности
- Через этот метод проверяется итог сборки: описание `/v4/posting/fbs/ship` — «Ответ с кодом 200 не гарантирует успешную сборку заказа. Используйте /v3/posting/fbs/get, чтобы проверить, что заказ собран. Если в ответе указан `result.substatus = ship_failed`, повторите сборку заказа».
- В примере ответа снимка отправление в `awaiting_packaging` имеет `substatus = posting_created` и `available_actions` включает `ship`, `ship_async`.
- Лимиты запросов в снимке не указаны.

## Не подтверждено источником
- Какие поля обязательны в ответе — спецификация не помечает `required`; какие поля присутствуют всегда, не описано.
- Статус/подстатус сразу после успешного `ship` (ожидается `awaiting_deliver`, но подстатус в источнике не назван; в примере `unfulfilled/list` для `awaiting_deliver` — `posting_in_carriage`, это лишь пример).
- Тип ответа при несуществующем `posting_number` (код 404 vs 400 и `code`/`message`) — не описан.
- Странности схемы: `delivery_price` и `price` — строки; `jw_uin` имеет невалидное значение `type`; `related_postings.related_posting_numbers` без `type: array`. Эмулятору следует опираться на примеры/описания, а не на формальную валидность этих мест.
- Страница https://docs.ozon.ru/api/seller/ не запрашивалась.
