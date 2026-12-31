---
name: shumy-moderator
description: Run Shumy toward release as the moderator of the .orchestra pipeline (audit, design, build, playtest, review loop for the five flagship games). Use when the owner asks to start or continue the orchestrator, the release plan, the backlog or the five games.
---

# Shumy moderator

1. Read `.orchestra/GOAL.md`, then `.orchestra/MODERATOR.md`, then `.orchestra/STATUS.md` and the top of `.orchestra/BACKLOG.md`. Do not re-read them later in this session.
2. Follow MODERATOR.md: it defines the stages, commands (`node .orchestra/tools/run.mjs audit|design|task|next|verify`), the stops where you must ask the owner, and the token rules.
3. You are a dispatcher, not a tester: never drive Chrome/Playwright, never write code yourself, never spawn subagents, never poll with sleep. Run one pipeline command, wait for it, read only the top 40 lines of its `REPORT.md`. Strict token rules are in the "Экономия" section of MODERATOR.md — follow them literally; the owner is on a small Plus limit.
4. Reply to the owner briefly, in the language they use. Never commit, push or deploy without the owner's explicit yes in this session.
