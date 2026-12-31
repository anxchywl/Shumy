#!/bin/bash
# хук перед вызовом инструмента: не даёт агенту прочитать секреты, переписать историю или влить в main
input=$(cat)
tool=$(printf '%s' "$input" | jq -r '.tool_name // ""')
block() { echo "остановлено .orchestra/guard.sh: $1" >&2; exit 2; }

if [ "$tool" != "Bash" ]; then
  file=$(printf '%s' "$input" | jq -r '.tool_input.file_path // .tool_input.path // ""')
  case "$(basename "$file")" in .env.example) ;; .env|.env.*) block "в .env лежат секреты, имена переменных смотри в .env.example" ;; esac
  exit 0
fi

command=$(printf '%s' "$input" | jq -r '.tool_input.command // ""')
has() { printf '%s' "$command" | grep -qE "$1"; }
has '(cat|less|head|tail|grep|rg|sed|awk|cp|mv|source|base64|curl|scp) [^|;&]*\.env($|[^.a-z]|\.(local|production|development))' && block "не читай и не перемещай .env"
has 'git add (-A|--all|\.( |$))' && block "добавляй файлы по имени"
has 'git (commit|push|merge)[^|;&]*--no-verify' && block "исправь то, что нашёл хук"
has 'git push[^|;&]* (--force|-f( |$)|\+)' && block "историю не переписываем"
has 'git reset --hard|git clean -[a-z]*f' && block "команда удаляет чужую работу, спроси человека"
if [ "$(git -C "${CLAUDE_PROJECT_DIR:-.}" config shumy.role)" = "contributor" ]; then
  has 'git push[^|;&]*[ :/]main( |$)' && block "в main вливает модератор, пушь pkg/<id>"
  has 'gh pr merge' && block "вливает модератор"
  if has 'git push' && ! has 'git push[^|;&]* (HEAD:refs/heads/)?(pkg|status)/'; then block "укажи ветку явно: git push -u origin pkg/<id>"; fi
fi
exit 0
