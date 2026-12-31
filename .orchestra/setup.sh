#!/bin/bash
# подготовка компьютера участника: печатает, чего не хватает и чем это исправить
# Макс запускает с --moderator, чтобы пушить в main
cd "$(git rev-parse --show-toplevel)" || exit 1
ok=1
miss() { printf 'missing  %s\n' "$1"; ok=0; }
need() { command -v "$1" >/dev/null 2>&1 && echo "ok       $1" || miss "$1: $2"; }
need git "xcode-select --install"
need node "brew install node@22"
need gh "brew install gh"
need jq "brew install jq"
need gitleaks "brew install gitleaks"
[ "$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)" -ge 22 ] || miss "node 22 или новее: brew install node@22"
gh auth status >/dev/null 2>&1 && echo "ok       gh: $(gh api user --jq .login)" || miss "вход в GitHub: gh auth login"
[ "$(gh api repos/anxchywl/Shumy --jq .permissions.push 2>/dev/null)" = "true" ] && echo "ok       право на запись" || miss "право на запись: прими приглашение на https://github.com/anxchywl/Shumy/invitations"
{ [ -n "$(git config user.name)" ] && [ -n "$(git config user.email)" ]; } || miss "имя автора: git config user.name и user.email"

if [ "$1" = "--moderator" ]; then git config shumy.role moderator; else git config shumy.role contributor; fi
git config core.hooksPath .githooks && echo "ok       роль: $(git config shumy.role), проверка секретов включена"

game=$(mktemp) tools=$(mktemp)
(cd games/kto-iz-nas && npm ci --no-audit --no-fund && npm test) >"$game" 2>&1 & game_pid=$!
if [ -f .orchestra/tools/package-lock.json ]; then (cd .orchestra/tools && npm ci --no-audit --no-fund) >"$tools" 2>&1 & tools_pid=$!; fi
wait $game_pid && echo "ok       тесты игры" || { echo "fail     тесты игры:"; tail -15 "$game"; ok=0; }
if [ -n "$tools_pid" ]; then wait $tools_pid && echo "ok       автоплейтест" || { echo "fail     автоплейтест:"; tail -5 "$tools"; ok=0; }; fi
rm -f "$game" "$tools"
.orchestra/check.sh && echo "ok       check.sh" || { echo "fail     check.sh"; ok=0; }
[ $ok -eq 1 ] && echo "ready" || { echo "исправь строки missing и fail и запусти снова"; exit 1; }
