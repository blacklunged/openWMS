# scripts

## check-invariants.sh

Быстрые grep-проверки инвариантов, которые запускаются хуком `PostToolUse` (после каждого `Edit`/`Write`, см. `.claude/settings.json`). При нарушении скрипт пишет в stderr строку с ID инварианта и завершается с кодом 2 — Claude Code возвращает это сообщение агенту, который только что записал файл. Без нарушений и при отсутствии каталогов/файлов — код 0.

| Инвариант | Что проверяется | Где |
|---|---|---|
| INV-02 | `Date.now()` / `new Date(` | `apps/api/src/modules/**`, `apps/api/src/integrations/**`, кроме сервиса часов (`clock/`, `*clock*.ts`) |
| INV-12 | строковые литералы статусов (`'NEW'`, `'PACKED'`, …) | `apps/api`, `apps/web`, `apps/tsd`, кроме `packages/shared` |
| INV-05 | домены площадок (`ozon.ru`, `wildberries.ru`, `market.yandex.ru`) | `apps/**` и `packages/**`, кроме `apps/api/src/integrations` и `apps/emulator` |

Не проверяются тесты (`*.test.*`, `*.spec.*`, `test/`), `fixtures/`, `docs/`, `scripts/`, `.claude/`.

Запуск вручную:

```bash
bash scripts/check-invariants.sh --all          # проверить все файлы apps/ и packages/
bash scripts/check-invariants.sh path/to/file.ts
```

Это эвристики на регулярных выражениях: возможны ложные срабатывания (например, строка `'NEW'` в несвязанном контексте) и пропуски (динамически собранные строки). Окончательное решение остаётся за `reviewer` (`.claude/agents/reviewer.md`).

> **TODO (после появления кода):** перенести эти проверки в правила ESLint (`no-restricted-syntax` / `no-restricted-imports` / собственные правила) и запускать их в CI; хук оставить как быструю обратную связь для агентов.
