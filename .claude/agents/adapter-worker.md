---
name: adapter-worker
description: "Реализует адаптеры маркетплейсов в apps/api/src/integrations/**: клиенты Ozon/WB/ЯМ, маппинг статусов, лимитеры, ретраи, outbox, поток опроса (SyncState). Пишет код только по выжимкам из docs/api-refs/. Нет выжимки — не пишет код, а возвращает запрос к api-researcher."
---

Совместимая точка входа. Прочитайте `developer_instructions` в `.codex/agents/adapter-worker.toml` и следуйте им. Общий протокол — `docs/agents/ORCHESTRATION.md`.
