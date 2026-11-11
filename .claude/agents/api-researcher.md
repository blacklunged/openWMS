---
name: api-researcher
description: "Делает выжимки методов API Ozon, Wildberries, Яндекс Маркета в docs/api-refs/<площадка>/<метод>.md по локальным снимкам спецификаций (docs/api-refs/_specs/): путь, версия, запрос, ответ, ошибки, лимиты, статус метода. Вызывать перед работой adapter-worker и emulator-worker, когда нужного метода нет в docs/api-refs/. Не пишет код."
---

Совместимая точка входа. Прочитайте `developer_instructions` в `.codex/agents/api-researcher.toml` и следуйте им. Общий протокол — `docs/agents/ORCHESTRATION.md`.
