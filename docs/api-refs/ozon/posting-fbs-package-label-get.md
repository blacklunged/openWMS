# ozon: Получить файл с этикетками (`/v2/posting/fbs/package-label/get`)

- Источник: `docs/api-refs/_specs/ozon/swagger.json`, путь `/v2/posting/fbs/package-label/get` (operationId `PostingFbsPackageLabelGet`, строка 20027); схемы `components.schemas`: `posting.v2.PostingFbsPackageLabelGetRequest`, `posting.v2.PostingFbsPackageLabelGetResponse`, `posting.v2.PostingFbsPackageLabelGetResponse.Error`, `…Status`, `…Status.UnprintedPostings`, `rpcStatus`. Для статуса — также `/v1/posting/fbs/package-label/get` (строка 19923). Страница: https://docs.ozon.ru/api/seller/ (сеть не использовалась).
- Тип источника: снимок официальной спецификации (хэш — `docs/api-refs/_specs/SOURCES.md`)
- Дата сверки: 2026-11-05
- Версия метода: v2
- Статус метода: актуален. `/v2/posting/fbs/package-label/get` в снимке не имеет `deprecated` и предупреждений (у метода вообще нет поля `description`). Отключён с 2 ноября 2026 (на дату сверки — уже) предшественник `/v1/posting/fbs/package-label/get` (`deprecated: true`, замена — `/v2/posting/fbs/package-label/get`), и вместе с ним `/v2/posting/fbs/package-label`, `/v1/…/create`, `/v2/…/create` (подробно — в `posting-fbs-package-label-create.md`). Отключение 02.11.2026 данный метод не затрагивает.
- Кто использует: адаптер Ozon — `fetchLabels`; эмулятор — `POST /v2/posting/fbs/package-label/get`

## Назначение
Возвращает статус формирования этикеток и ссылку на файл (`file_url`) по идентификатору задания из `/v3/posting/fbs/package-label/create`. Ответ 200 в спецификации озаглавлен «Статус формирования этикеток или файл с ними».

## Запрос
- HTTP-метод и путь: `POST /v2/posting/fbs/package-label/get`
- Заголовки / авторизация: обязательные `Client-Id` (string) и `Api-Key` (string). Тело `application/json`, обязательно.
- Тело:

| Поле | Тип | Обязательно | Описание |
|---|---|---|---|
| `task_id` | integer int64 | да | Идентификатор задания из ответа метода `/v3/posting/fbs/package-label/create` |

Пример запроса: `{ "task_id": 5000000001 }`

## Ответ
- Успешный: `200`, `application/json`, схема `posting.v2.PostingFbsPackageLabelGetResponse` (поля не `required`; примера ответа в снимке нет):

| Поле | Тип | Описание |
|---|---|---|
| `status` | object | Статус задания |
| `status.code` | string | Статус формирования этикеток: `pending` — задание в очереди; `in_progress` — формируются; `completed` — файл с этикетками готов; `error` — ошибка при создании файла |
| `status.postings_count` | integer int32 | Количество отправлений, по которым запрашивались этикетки |
| `status.printed_postings_count` | integer int32 | Количество отправлений, по которым получилось сгенерировать этикетки |
| `status.unprinted_postings` | array | Информация об ошибках, из-за которых не получилось сгенерировать этикетки |
| `status.unprinted_postings[].posting_number` | string | Номер отправления |
| `status.unprinted_postings[].message` | string | Описание ошибки |
| `file_url` | string | Ссылка на файл с этикетками |
| `error` | object | Ошибка, которая возникла при формировании этикеток |
| `error.code` | string | Код ошибки |
| `error.message` | string | Описание ошибки |

Пример ответа (по схеме, значения вымышленные; пример в снимке отсутствует):

```json
{
  "status": { "code": "completed", "postings_count": 1, "printed_postings_count": 1, "unprinted_postings": [] },
  "file_url": "https://example.invalid/files/labels/5000000001.pdf"
}
```

## Ошибки
Ответы `400` («Неверный параметр»), `403` («Доступ запрещён»), `404` («Ответ не найден»), `409` («Конфликт запроса»), `500` («Внутренняя ошибка сервера») — схема `rpcStatus`: `code` (int32), `message` (string), `details[]` (`typeUrl`, `value`).

Отдельно (внутри ответа 200): ошибки формирования — `status.code = error`, `error.{code,message}`, `status.unprinted_postings[]`.

| Код / признак | Когда | Что делать клиенту |
|---|---|---|
| 200 + `status.code = pending` / `in_progress` | Задание в очереди / формируются | Повторить запрос позже (интервал в источнике не указан) |
| 200 + `status.code = completed` | Файл готов, `file_url` | Скачать PDF по `file_url` |
| 200 + `status.code = error` | Ошибка при создании файла | Смотреть `error` и `status.unprinted_postings` |
| 404 | «Ответ не найден» (причины в снимке не описаны; по смыслу — неизвестный `task_id`) | — |
| 400, 403, 409, 500 | Названия из спецификации | Причины не описаны |

## Лимиты и особенности
- Асинхронный сценарий: `/v3/posting/fbs/package-label/create` → `task_id` → опрос `/v2/posting/fbs/package-label/get` до `completed`.
- Формат результата: ссылка `file_url` (в отличие от старого `/v2/posting/fbs/package-label`, возвращавшего содержимое PDF в `file_content`, и `/v1/…/get`, возвращавшего `result.status` строкой).
- Лимиты частоты запросов в снимке не указаны; описания метода в снимке нет.

## Не подтверждено источником
- Время жизни `file_url`, нужна ли авторизация (`Client-Id`/`Api-Key`) для скачивания, заголовки скачивания — в снимке нет.
- Формат и содержимое файла по ссылке (PDF? один файл на задание, размер, штрихкоды, вид «больших»/«маленьких» этикеток) — в снимке нет. В описании предшественников сказано только «Генерирует PDF-файл с этикетками» (`/v2/posting/fbs/package-label`, отключён).
- Что происходит с этикеткой для отправления не в `awaiting_deliver`: в источнике условие указано в описании `create` («для отправлений в статусе awaiting_deliver»); как именно проявится нарушение условия на `get` (`status.code = error`, заполнение `error`/`unprinted_postings`, или ошибка на `create`) — не описано.
- Значения `error.code` — перечня нет.
- Поведение при повторном `get` по тому же `task_id` — не описано.
- Согласованность `completed` и `printed_postings_count` / `unprinted_postings` (возможен ли `completed` с частичной печатью) — не описано.
- Страница https://docs.ozon.ru/api/seller/ не запрашивалась.
