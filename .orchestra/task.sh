#!/bin/bash
# очередь задач в GitHub Issues: модератор раздаёт по слотам, лид-сессии берут и сдают
# состояния: ready, doing, review, fix, blocked; закрытая задача принята
set -o pipefail
repo=${SHUMY_REPO:-anxchywl/Shumy}
states="ready doing review fix blocked"
cd "$(git rev-parse --show-toplevel)" || exit 1
die() { echo "$1" >&2; exit 1; }

# репозиторий публичный: задачей считается только issue владельца с меткой task
tasks() {
  gh issue list -R "$repo" --state "${1:-open}" --author "${repo%%/*}" --label task -L 300 --json number,title,labels,body,updatedAt |
    jq 'def tag(p): [.labels[].name | select(startswith(p)) | ltrimstr(p)][0];
      map({n: .number, title, slot: tag("slot:"), state: (tag("state:") // "blocked"), prio: (tag("p") // "2"), updatedAt,
        needs: ([.body | scan("(?m)^\\*\\*Зависит от:\\*\\*(.*)$")[0] | scan("[a-z][a-z0-9-]+")])}) | sort_by(.prio, .n)'
}
one() { local t; t=$(tasks | jq -e --argjson n "$1" '.[] | select(.n == $n)') || die "нет открытой задачи $1"; echo "$t"; }
move() {
  local args=() s
  for s in $states; do [ "$s" = "$2" ] || args+=(--remove-label "state:$s"); done
  gh issue edit "$1" -R "$repo" --add-label "state:$2" "${args[@]}" >/dev/null
}
moderator() { [ "$(git config shumy.role)" = moderator ] || die "это делает модератор"; }
number() { [[ "$1" =~ ^[0-9]+$ ]] || die "нужен номер задачи"; }

case "$1" in
  init) # создать метки, один раз
    moderator
    for l in task $(printf 'state:%s ' $states) slot:askar-{1,2,3} slot:max-{1,2,3} p1 p2 p3; do gh label create "$l" -R "$repo" --force >/dev/null || die "метка $l"; done ;;

  new) # new <файл>: задача по TASK_TEMPLATE.md
    moderator; [ -f "$2" ] || die "нет файла $2"
    title=$(sed -n 's/^# //p' "$2" | head -1)
    slot=$(sed -n 's/^\*\*Слот:\*\* *//p' "$2" | head -1); prio=$(sed -n 's/^\*\*Приоритет:\*\* *//p' "$2" | head -1)
    [[ "$slot" =~ ^(askar|max)-[1-3]$ && "$prio" =~ ^p[1-3]$ && "$title" =~ ^[a-z0-9-]+:\  ]] || die "проверь заголовок, слот и приоритет в $2"
    tasks all | jq -e --arg id "${title%%:*}:" 'any(.title | startswith($id))' >/dev/null && die "задача ${title%%:*} уже есть"
    state=ready; grep -qE '^\*\*Зависит от:\*\* *нет' "$2" || state=blocked
    gh issue create -R "$repo" --title "$title" --body-file "$2" --label "task,state:$state,slot:$slot,$prio" ;;

  board) # board [askar|max]: кто что делает
    tasks | jq -r --arg who "$2" '"СЛОТ|СОСТОЯНИЕ|№|ЗАДАЧА", (map(select(.slot | startswith($who))) | sort_by(.slot, .state, .prio)[] | "\(.slot)|\(.state)|\(.n)|\(.title)")' | column -t -s '|' ;;

  next) # next <askar|max>: что запустить сейчас, не больше одной задачи на слот; правки раньше новых
    [ -n "$2" ] || die "next askar или next max"
    tasks | jq -r --arg who "$2-" 'map(select(.slot | startswith($who))) | group_by(.slot)[]
      | if any(.state == "doing") then empty else (map(select(.state == "fix")) + map(select(.state == "ready")))[0] // empty end
      | "\(.n)\t\(.slot)\t\(.state)\t\(.title)"' ;;

  show) # show <№>: задача и переписка, только от участников репозитория
    number "$2"; one "$2" >/dev/null || exit 1
    gh issue view "$2" -R "$repo" --json title,body,comments | jq -r '"# \(.title)\n\n\(.body)", (.comments[] | select(.authorAssociation | IN("OWNER", "MEMBER", "COLLABORATOR")) | "\n--- \(.author.login), \(.createdAt)\n\(.body)")' ;;

  take) # take <№>: занять слот
    number "$2"; task=$(one "$2") || exit 1
    jq -e '.state | IN("ready", "fix")' <<<"$task" >/dev/null || die "задача $2 не готова: $(jq -r .state <<<"$task")"
    slot=$(jq -r .slot <<<"$task")
    tasks | jq -e --arg s "$slot" 'any(.slot == $s and .state == "doing")' >/dev/null && die "слот $slot занят"
    move "$2" doing && echo "ветка: pkg/$(jq -r '.title | split(":")[0]' <<<"$task")" ;;

  done|ask|fix) # done|ask|fix <№> <файл>: сдать отчёт, задать вопрос, вернуть с правками
    number "$2"; [ -f "$3" ] || die "нужен файл с текстом"; one "$2" >/dev/null || exit 1
    case "$1" in done) to=review ;; ask) to=blocked ;; fix) moderator; to=fix ;; esac
    gh issue comment "$2" -R "$repo" --body-file "$3" >/dev/null && move "$2" "$to" && echo "$2: $to" ;;

  ready) moderator; number "$2"; one "$2" >/dev/null || exit 1; move "$2" ready ;; # снять блокировку после ответа

  accept) # accept <№>: закрыть после слияния и открыть зависимые задачи
    moderator; number "$2"; one "$2" >/dev/null || exit 1
    gh issue close "$2" -R "$repo" >/dev/null || exit 1
    open=$(tasks | jq --argjson n "$2" 'map(select(.n != $n))')
    id=$(gh issue view "$2" -R "$repo" --json title --jq '.title | split(":")[0]')
    jq -r --arg id "$id" '(map(.title | split(":")[0])) as $open | .[] | select(.state == "blocked" and (.needs | index($id)) and ((.needs - $open) == .needs)) | .n' <<<"$open" |
      while read -r n; do move "$n" ready && echo "открыта задача $n"; done ;;

  wait) # wait <askar|max|all> [секунды]: для Monitor, строка на каждое изменение, иначе тишина
    who=$2; [ "$who" = all ] && who=""
    snapshot() { tasks | jq -r --arg who "$who" '.[] | select(.slot | startswith($who)) | "\(.n) \(.slot) \(.state) \(.title) [\(.updatedAt)]"'; }
    seen=$(snapshot)
    while sleep "${3:-60}"; do
      now=$(snapshot) || continue; [ -n "$now" ] || continue
      comm -13 <(sort <<<"$seen") <(sort <<<"$now"); seen=$now
    done ;;

  *) sed -n 's/^  \([a-z|]*\)) # /\1: /p' "$0"; exit 1 ;;
esac
