#!/bin/bash
# короткий автоплейтест: режимы стартуют, нет исключений js и ответов 5xx
# использование: .orchestra/smoke.sh vote,quiz [порт]
cd "$(git rev-parse --show-toplevel)" || exit 1
out=${SMOKE_OUT:-$(mktemp -d)}
node .orchestra/tools/playtest.mjs --modes "$1" --players 4 --seconds 20 --no-site --port "${2:-5291}" --out "$out" || exit 1
bad=$(jq -r '.modes | to_entries[] | .key as $m | .value
  | (if .crashed then "\($m): прогон упал: \(.crashed | split("\n")[0])" elif .started != true then "\($m): игра не началась" else empty end),
    (.issues[]? | select(.kind | test("исключение|5xx|HTTP 5"; "i")) | "\($m): \(.kind) \(.detail)")' "$out/report.json")
[ -z "$bad" ] || { echo "$bad"; exit 1; }
echo "smoke: $1 в порядке"
