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

## specs/fetch-specs-browser.mjs

Сохраняет OpenAPI/Swagger-файлы, которые страница документации площадки сама загружает в браузере (то же, что вручную через DevTools → Network). Использует Playwright (Chromium, headless).

```bash
cd scripts/specs
pnpm install                      # или npm install
pnpm exec playwright install chromium
node fetch-specs-browser.mjs ozon "https://docs.ozon.ru/api/seller/"
node fetch-specs-browser.mjs wb "<url раздела OpenAPI на dev.wildberries.ru>" --headed
```

Результат — в `docs/api-refs/_specs/<площадка>/`: файл спецификации и `*.meta.json` (URL, дата, SHA-256).

Ограничения и правила:
- Скрипт **ничего не обходит**: User-Agent не подменяется, прокси и stealth нет. При ответе 403/429/498 он останавливается (код 3) и повторов не делает. В этом случае скачайте файл вручную.
- Это публичные страницы для личного использования автора; перед публикацией проверьте лицензию и условия использования файлов. Снимки Ozon и WB в git не коммитятся (см. `.gitignore`).
- Правило определения файла: JSON с ключом `openapi`/`swagger` или YAML, начинающийся с него. Другие ответы игнорируются.

## specs/crawl-docs-browser.mjs

Обходит публичные страницы документации API (Ozon, WB) в Chromium и сохраняет каждую как Markdown — сырой материал для `api-researcher` (выжимки по `docs/api-refs/README.md` пишутся по нему).

```bash
cd scripts/specs
node crawl-docs-browser.mjs ozon "<стартовый URL раздела>" --dry-run   # сначала только список страниц
node crawl-docs-browser.mjs ozon "<стартовый URL раздела>" --prefix /api/seller/ --max 100
node crawl-docs-browser.mjs wb "<стартовый URL раздела>" --headed
```

Результат — в `docs/api-refs/_docs/<площадка>/`: `<путь>.md` (в шапке URL, дата, SHA-256) и `INDEX.json`. Каталог вне git (см. `.gitignore`).

Правила: ходит последовательно, пауза между страницами ≥ 1 с (по умолчанию 2 с), учитывает `robots.txt`, обходит только ссылки под `--prefix`. Ничего не обходит: при 403/429/498 останавливается с кодом 3. Рекомендуется начинать с `--dry-run`. Конвертация в Markdown эвристическая (main/article, таблицы, код, списки): сверяйте важные поля с исходной страницей.
