---
name: emulator-worker
description: "Реализует эмулятор маркетплейсов (apps/emulator), генератор заказов (packages/order-stream), а также packages/gs1, packages/simulator и fixtures/. Эндпоинт эмулятора добавляет только если его вызывает адаптер WMS. Вызывать для задач эмулятора, генератора, SimClock, разбора GS1, симулятора."
---

Совместимая точка входа. Прочитайте `developer_instructions` в `.codex/agents/emulator-worker.toml` и следуйте им. Общий протокол — `docs/agents/ORCHESTRATION.md`.
