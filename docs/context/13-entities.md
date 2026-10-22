## 13. Сущности и статусы

### 13.1. Сущности

| Сущность | Ключевые поля |
|---|---|
| Owner | владелец товара (в MVP один) |
| User / Role | роли, бейдж |
| Product | SKU, название, габариты, вес, флаги, фото, статус, owner, физический ШК (`physicalBarcodeId`), флаг «требует маркировки на приёмке» |
| Barcode | значение, символика, **роль** (`STORAGE` — физически на товаре / `CHANNEL` — код из карточки площадки / `ALIAS`), **источник** (`MANUFACTURER`, `GS1_OWN`, `MP_WB`, `MP_OZON`, `MP_YM`, `INTERNAL`), товар, owner (уникальность в рамках owner) |
| MarketplaceAccount | площадка, owner, учётные данные (зашифр.), ID склада/кампании на площадке, статус |
| MarketplaceListing | аккаунт, offerId, externalId, товар |
| Location | код, зона, тип, координаты, вместимость |
| Container (LPN) | ШК, тип (тоут/короб/тележка/паллета), статус |
| StockItem | товар, owner, ячейка/тара, количество, статус |
| StockMovement | откуда, куда, товар, количество, причина, задание, сотрудник, время, operationId |
| Reservation | строка заказа, товар, количество, статус |
| MarkingCode | код целиком, GTIN, серийный номер, товар, статус, строка заказа |
| Inbound / InboundLine | поставщик, ожидалось/принято, состояние, расхождения |
| Order / OrderLine | аккаунт, внешний ID, cut-off, плановая отгрузка, статус |
| Wave / Task / TaskLine | тип, исполнитель, маршрут, статус |
| Package (грузоместо) | заказ, номер места, состав, тара, габариты, `mpPackageRef`, этикетка (статус `NOT_REQUESTED`/`PENDING`/`READY`/`FAILED`, формат, файл, значение ШК для контрольного скана), внутренний `PKG-…` |
| Shipment | ключ (`11-shipment.md §11`), заказы, внешний ID (акт/поставка), документы, статус |
| Trip (SHOULD) | рейс: несколько отгрузок в одной машине |
| Return / ReturnLine | исходный заказ, решение |
| InventoryCount | ячейки, результаты, расхождения |
| Document | `12-documents.md §12.3` |
| PrinterProfile | станция, host, порт 9100, язык (ZPL/TSPL), dpi, рулон (ширина×высота, тип печати) |
| ChannelLabelingRule | площадка, нужен ли код площадки на товаре, размер этикетки, переопределения по категориям |
| SyncState | аккаунт × поток, курсор, next_run_at, ошибки (`14-15-integrations.md §15`) |

### 13.2. Статусы заказа (внутренние)

```
NEW ─► IN_WAVE ─► PICKING ─► PICKED ─► (SORTED) ─► PACKED ─► IN_SHIPMENT ─► HANDED_OVER
  │                                                                              │
  ├─► NO_STOCK (оверселлинг)                                         DELIVERED / RETURNED
  ├─► DATA_ERROR (несопоставленный оффер)
  └─► CANCELLED (с любого этапа до HANDED_OVER)
```

Маппинг во внешние статусы — в адаптерах.

### 13.3. Задания

Типы: `PUTAWAY`, `PICK`, `SORT`, `PACK`, `SHIP_LOAD`, `RETURN_TO_CELL`, `UNPACK`, `RETURN_RECEIVE`, `COUNT`, `MOVE`, `LABEL` (маркировка товаров без ШК на приёмке).
Статусы: `CREATED → ASSIGNED → IN_PROGRESS → DONE / CANCELLED / PROBLEM`.
