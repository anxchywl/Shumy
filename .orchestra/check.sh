#!/bin/bash
# быстрая проверка, работает как Stop-хук и в CI: секреты, синтаксис, признаки шаблонного дизайна
# код 2 возвращает сессию к работе, пока ошибка не исправлена
# --update записывает новый счёт дизайна, если он уменьшился
root=$(git -C "${CLAUDE_PROJECT_DIR:-.}" rev-parse --show-toplevel 2>/dev/null) || exit 0
cd "$root" || exit 0
baseline=.orchestra/design_baseline.txt
problems=""

count_design() {
  git ls-files -co --exclude-standard -- site games/kto-iz-nas/public | grep -E '\.(css|html|js)$' | while read -r file; do
    [ -f "$file" ] && perl -CSD -ne '
      $c{gradient}++ while /(?:linear|radial|conic)-gradient\(/g;
      $c{glass}++ while /backdrop-filter:|filter:\s*blur/g;
      $c{glow}++ while /text-shadow:/g;
      $c{emoji}++ while /[\x{1F300}-\x{1FAFF}\x{2728}]/g;
      END { print "$_ $ARGV $c{$_}\n" for sort keys %c }' "$file"
  done | sort
}

current=$(count_design)
if [ "$1" = "--update" ]; then printf '%s\n' "$current" > "$baseline"; echo "записано в $baseline"; exit 0; fi

if command -v gitleaks >/dev/null 2>&1; then
  for mode in "--staged" ""; do
    out=$(gitleaks git --pre-commit $mode --redact -v --no-banner . 2>&1) || \
      problems+="похоже на секрет в незакоммиченных изменениях:"$'\n'"$(printf '%s\n' "$out" | grep -E 'RuleID|File|Line')"$'\n'
  done
else
  problems+="нет gitleaks: brew install gitleaks"$'\n'
fi
tracked=$(git ls-files -co --exclude-standard | grep -E '(^|/)\.env($|\.)' | grep -v '\.env\.example$')
[ -n "$tracked" ] && problems+="файл с секретами не в .gitignore: $tracked"$'\n'

while read -r file; do
  [ -f "$file" ] || continue
  out=$(node --check "$file" 2>&1) || problems+="синтаксис: $file"$'\n'"$(printf '%s\n' "$out" | head -5)"$'\n'
done < <({ git diff --name-only HEAD; git ls-files -o --exclude-standard; [ -n "$CI" ] && git ls-files; } | grep -E '^(site|games)/.*\.js$' | sort -u)

worse=$(awk 'NR==FNR { old[$1" "$2]=$3; next } NF==3 && $3 > old[$1" "$2]+0 { print $2": "$1" было "old[$1" "$2]+0", стало "$3 }' "$baseline" <(printf '%s\n' "$current"))
[ -n "$worse" ] && problems+="прибавилось запрещённых приёмов, см. .orchestra/DESIGN_RULES.md:"$'\n'"$worse"$'\n'

if [ -n "$problems" ]; then printf '%s' "$problems" | head -60 >&2; echo "исправь это до конца хода" >&2; exit 2; fi
