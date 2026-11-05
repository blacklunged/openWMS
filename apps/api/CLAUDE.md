# apps/api — backend WMS (NestJS)

Читать: `docs/context/10-processes.md`, `13-entities.md`, `14-15-integrations.md`; по необходимости `07`, `08`, `09`, `11`, `12`.

- `src/modules/**` — доменные модули (ядро). Ядро не знает о площадках: INV-04, INV-05.
- `src/integrations/**` — единственное место, где есть названия статусов площадок, версии методов, HTTP к площадкам, лимитеры, outbox: INV-05, INV-06.
- Остатки меняются только через `StockMovement` (INV-01) и с блокировкой строки остатка в транзакции (INV-11) — с тестами на гонки.
- Время — только через инжектируемый сервис часов (INV-02); `Date.now()` / `new Date()` в доменном коде запрещены.
- Статусы и типы импортируются из `packages/shared`, свои литералы не заводить (INV-12).
- Операции ТСД принимают `operationId` и идемпотентны (INV-03).
- Заказ сопоставляется с товаром по `offer_id` через `MarketplaceListing` (INV-14).
- `schema.prisma`, миграции и интерфейс адаптера `src/integrations/marketplace-adapter.port.ts` меняет только contract-owner.
