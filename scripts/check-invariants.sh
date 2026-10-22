#!/usr/bin/env bash
# Эвристические grep-проверки инвариантов (INV-02, INV-05, INV-12).
#
# Режимы:
#   хук PostToolUse (Edit|Write): JSON события приходит на stdin, берётся tool_input.file_path;
#   scripts/check-invariants.sh <файл>...  — проверить перечисленные файлы;
#   scripts/check-invariants.sh --all      — проверить все файлы в apps/ и packages/.
#
# Код выхода: 0 — нарушений нет (или нечего проверять); 2 — нарушения найдены, сообщение
# в stderr с ID инварианта (для PostToolUse exit 2 возвращает stderr агенту).
# Скрипт не падает, если каталогов или файлов ещё нет.

set -u

violations=0

report() { # <INV-ID> <файл> <номер строки> <сообщение>
  printf '%s: %s:%s: %s\n' "$1" "$2" "$3" "$4" >&2
  violations=$((violations + 1))
}

scan() { # <INV-ID> <файл> <регэксп> <сообщение>
  local id=$1 file=$2 re=$3 msg=$4 line
  while IFS= read -r line; do
    [ -n "$line" ] && report "$id" "$file" "${line%%:*}" "$msg"
  done < <(grep -nE -- "$re" "$file" 2>/dev/null)
}

check_file() {
  local f=$1
  [ -f "$f" ] || return 0

  case "$f" in
    *.ts|*.tsx|*.js|*.jsx|*.mjs|*.cjs) ;;
    *) return 0 ;;
  esac
  case "$f" in
    */node_modules/*|*/dist/*|*/build/*|*/.claude/*|*/docs/*|*/fixtures/*|*/scripts/*) return 0 ;;
    *.test.*|*.spec.*|*/test/*|*/tests/*|*/__tests__/*) return 0 ;;
  esac

  # INV-02: время только через сервис часов (домен и интеграции API, кроме самого сервиса часов)
  case "$f" in
    */apps/api/src/modules/*|*/apps/api/src/integrations/*)
      case "$f" in
        */clock/*|*clock*.ts) ;;
        *) scan INV-02 "$f" 'Date\.now\(\)|new Date\(' \
             'Date.now()/new Date() в доменной логике запрещены — используйте инжектируемый сервис часов (время в UTC)' ;;
      esac ;;
  esac

  # INV-12: статусы и типы только из packages/shared (строковые литералы статусов вне shared)
  case "$f" in
    */packages/shared/*) ;;
    */apps/api/*|*/apps/web/*|*/apps/tsd/*)
      scan INV-12 "$f" \
        "['\"\`](NEW|IN_WAVE|PICKING|PICKED|SORTED|PACKED|IN_SHIPMENT|HANDED_OVER|NO_STOCK|DATA_ERROR|CANCELLED|DELIVERED|RETURNED|PLANNED|LOADING|CLOSED|ACCEPTED|DISCREPANCY|CREATED|ASSIGNED|IN_PROGRESS|DONE|PROBLEM|DRAFT|ACTIVE|ARCHIVED)['\"\`]" \
        'строковый литерал статуса вне packages/shared — импортируйте enum/тип из packages/shared' ;;
  esac

  # INV-05: обращения к доменам площадок только в модуле интеграций (и в эмуляторе)
  case "$f" in
    */apps/api/src/integrations/*|*/apps/emulator/*) ;;
    */apps/*|*/packages/*)
      scan INV-05 "$f" 'ozon\.ru|wildberries\.ru|market\.yandex\.ru' \
        'домен площадки вне apps/api/src/integrations — обращения к МП только через модуль интеграций' ;;
  esac
}

files=()
if [ "$#" -gt 0 ] && [ "$1" = "--all" ]; then
  for d in apps packages; do
    [ -d "$d" ] || continue
    while IFS= read -r p; do files+=("$p"); done < <(find "$d" -type f \
      \( -name '*.ts' -o -name '*.tsx' -o -name '*.js' -o -name '*.jsx' -o -name '*.mjs' -o -name '*.cjs' \) \
      -not -path '*/node_modules/*' 2>/dev/null)
  done
elif [ "$#" -gt 0 ]; then
  files=("$@")
else
  input=""
  # JSON хука приходит сразу и stdin закрывается; таймаут защищает от зависания при ручном запуске
  if [ ! -t 0 ]; then IFS= read -r -t 2 -d '' input || true; fi
  path=""
  if [ -n "$input" ]; then
    if command -v jq >/dev/null 2>&1; then
      path=$(printf '%s' "$input" | jq -r '.tool_input.file_path // empty' 2>/dev/null || true)
    else
      path=$(printf '%s' "$input" | sed -n 's/.*"file_path"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -n1)
    fi
  fi
  [ -n "$path" ] && files=("$path")
fi

if [ "${#files[@]}" -gt 0 ]; then
  for f in "${files[@]}"; do
    case "$f" in /*) ;; *) f="$PWD/$f" ;; esac
    check_file "$f"
  done
fi

if [ "$violations" -gt 0 ]; then
  echo "check-invariants: найдено нарушений: $violations. Исправьте их (ID инварианта — docs/context/06-invariants.md)." >&2
  exit 2
fi
exit 0
