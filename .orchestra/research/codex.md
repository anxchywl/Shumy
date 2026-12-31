# Codex: effective and cost-efficient use (research, 2026-12-11)

Note: Codex docs moved from developers.openai.com/codex/* to learn.chatgpt.com (308 redirects). "Local catalog" = `~/.codex/models_cache.json` on this machine (what the CLI actually received from the server).

## 0. Models

| Model | Purpose (official) | API $/1M in / cached / out (≤272K ctx) | Codex credits/1M in / cached / out | Codex context | Effort |
|---|---|---|---|---|---|
| gpt-6.2-astra | hardest end-to-end work | 8.00 / 0.40 / 40.00 | 200 / 10 / 1000 | 272K default, up to 1M | start with client default |
| gpt-6.2-sol | everyday coding/writing | 2.00 / 0.10 / 10.00 | 50 / 2.5 / 250 | 500K default, up to 1M | start with client default |
| gpt-6.1-terra | fast, efficient; visual understanding, computer use | 1.00 / 0.05 / 5.00 | 25 / 1.25 / 125 | 500K (local catalog) | not stated |
| gpt-6-luna | most efficient; high-volume extraction/summarization/focused coding | 0.10 / 0.01 / 0.50 | 2.5 / 0.25 / 12.5 | 272K (local catalog) | start with High; no Ultra |
| gpt-reserve | not on any official page | not listed | not listed | 272K (local catalog, hidden) | default medium (catalog) |

- Purposes, contexts, effort: https://learn.chatgpt.com/docs/models ; API prices (long context >272K input is ~2x input, 1.5x output): https://developers.openai.com/api/docs/pricing ; credits: https://learn.chatgpt.com/codex/pricing
- Local catalog: all four have `default_reasoning_level` low (Sol/Astra/Terra) or medium (Luna/reserve), `default_verbosity: low`, `default_reasoning_summary: none`, tool-output `truncation_policy` 10,000 tokens. gpt-reserve is `visibility: hide`, described as "Fast and affordable agentic coding model". Secondary sources say it is the "Luna Reserve" fallback allowance after limits run out (unverified): https://smartscope.blog/en/blog/gpt-reserve-it-luna-reserve-triggers-codex-switch-2026/

## 1. Prompting guidance

- Brief Codex "the way you'd ask a colleague who knows the project", state concrete success criteria and what you will check; let it infer style from the code. Instead of "be thorough", say "what counts as finished and where you want it to be exhaustive". Effort: Medium for a quick survey, High for tracing one cause across systems, Extra High for interacting causes. https://learn.chatgpt.com/codex/learn/prompting-gpt-6-2-astra
- A good prompt names the behavior, points to code/repro, lists constraints explicitly ("Keep the fix minimal"), and says how to verify ("run lint + the smallest relevant test suite. Report the commands and results"). https://learn.chatgpt.com/codex/prompting
- GPT-6.2 is "more concise and direct by default"; revisit "be concise" lines. Start API effort at `medium`. Put stable instructions first (developer message) so they are cacheable. Final answer should be self-contained, no working shorthand. https://developers.openai.com/api/docs/guides/prompt-guidance
- Not found in official docs: guidance on preambles, ALL-CAPS/emphatic language, prompt length, or non-English prompts. Secondary measurement: Russian costs ~1.19x English tokens with o200k (https://hackernoon.com/the-hidden-language-tax-making-ai-more-expensive-for-non-english-users). No evidence Russian degrades quality; the cost is ~20% on prompt tokens.

## 2. AGENTS.md

- Global: `$CODEX_HOME` (default `~/.codex`) `AGENTS.override.md` else `AGENTS.md`. Project: from git root down to cwd, at most one file per directory (`AGENTS.override.md`, `AGENTS.md`, then `project_doc_fallback_filenames`). Concatenated root-first; closer files override. Combined cap `project_doc_max_bytes` = 32 KiB; empty files skipped. The chain is built "once per run" - i.e. every `codex exec` invocation re-reads and re-sends it. https://learn.chatgpt.com/codex/agent-configuration/agents-md
- Keep it lean: only requirements Codex can't infer. https://learn.chatgpt.com/codex/learn/prompting-gpt-6-2-astra ; pricing page lists "Shorten your AGENTS.md, or nest it" as a limit-saving tip. https://learn.chatgpt.com/codex/pricing
- Cost: it is part of the stable prefix, so after the first call it is mostly billed as cached (5% of input price). Injection role (user vs developer) is not documented.
- Observed here: `~/.codex/AGENTS.md` is 4,154 bytes and is loaded by every pipeline call; `--ignore-user-config` skips config.toml, not AGENTS.md (docs list them separately). https://learn.chatgpt.com/codex/non-interactive-mode

## 3. Prompt caching

- Automatic; whole prefix must match. Minimum 1,024 tokens (GPT-5.6+). Default TTL 30m (`12h` option, API only). Cache reads 0.05x input for 6.2 Astra/Sol, 6.1 Sol/Terra; 0.1x for others. API writes cost 1.25x (30m) / 2.5x (12h). Breakers: any change before the breakpoint, and changes to `model`, `tools`, `text.format` (output schema), `reasoning.effort`, `text.verbosity`, compaction/truncation, editing instead of appending. Images in history can be cached. Put static content first, dynamic last. https://developers.openai.com/api/docs/guides/prompt-caching
- Codex plans: "Codex has no separate cache-write charge"; cached input is 10 vs 200 credits for Astra. https://learn.chatgpt.com/codex/pricing
- `--json` reports `cached_input_tokens` on `turn.completed`. https://learn.chatgpt.com/codex/non-interactive-mode
- Implication (my calculation from credit rates, Sol): a reviewer with 400K input at ~90% cached = 40K x 50 + 360K x 2.5 ≈ 2.9 credits of input; a 40K uncached prompt = 2.0 credits. The "10x fewer tokens" win is ~1.5x in money unless the 40K prompt also hits cache. Output and reasoning tokens (250 credits/1M on Sol) often dominate.

## 4. `codex exec` cost features

- `--json` (usage: `input_tokens`, `cached_input_tokens`, `output_tokens`, `reasoning_output_tokens`), `-o`, `--output-schema`, `--ephemeral` (no rollout files), `--ignore-user-config`, `--sandbox`, `codex exec resume --last|<ID>` (reuses cwd/sandbox; put `-C`/`--sandbox` before `resume`). https://learn.chatgpt.com/codex/non-interactive-mode
- `codex exec fork <id> [prompt]` added in 0.148.0-alpha.2 (release-note mirror, not in official exec docs): https://techdevnotes.com/releases/codex-cli/0.148.0-alpha.2
- Config keys (https://learn.chatgpt.com/codex/config-file/config-reference): `model_reasoning_effort` (low|medium|high|xhigh|max|ultra), `model_reasoning_summary` (auto|concise|detailed|none), `model_verbosity` (low|medium|high), `hide_agent_reasoning` (display only), `tool_output_token_limit` (per-tool-output history budget), `mcp_servers.<id>.tools.<tool>.output_token_limit`, `model_auto_compact_token_limit` (+ `_scope`), `model_post_turn_compact_threshold_percent`, `model_context_window`, `web_search = "disabled"|"cached"(default)|"indexed"|"live"` (live under full-access sandbox), `skills.include_instructions`, `skills.bundled.enabled`, `mcp_servers.<id>.enabled`, profiles via `--profile` (`$CODEX_HOME/<name>.config.toml`).
- Speed tiers multiply usage: Fast 2-2.5x, Ultrafast 6-8x. https://learn.chatgpt.com/codex/pricing

## 5. Subagents and skills

- Subagents are on by default (`agents.enabled = true`); custom agents are TOML in `~/.codex/agents/` or `.codex/agents/` (`name`, `description`, `developer_instructions`, optional `model`); `agents.default_subagent_model`, `agents.default_subagent_reasoning_effort`, `agents.max_concurrent_threads_per_session`. Subagents inherit parent sandbox/approvals and cannot override them. Docs: they "use more tokens than comparable single-agent runs". https://learn.chatgpt.com/codex/agent-configuration/subagents
- Feature registry: `multi_agent` = Deprecated (on); `multi_agent_v2` = Stable but default off. https://raw.githubusercontent.com/openai/codex/main/codex-rs/features/src/lib.rs . InfoWorld reports V2 hides parent-to-child instructions: https://www.infoworld.com/article/4197328/codex-multi-agent-v2-update-raises-developer-concerns-over-agent-transparency.html
- Skills: directory with `SKILL.md` (`name`, `description` frontmatter; optional `scripts/`, `references/`, `assets/`, `agents/openai.yaml`). Paths: `.agents/skills` from cwd up to repo root, `$HOME/.agents/skills`, `/etc/codex/skills`, bundled. Only name+description+path load at startup (≤2% of context, cap `skills.max_context_tokens` 10,000); full SKILL.md loads when selected; `$name` invokes explicitly. https://learn.chatgpt.com/codex/build-skills
- Verdict: no official evidence that native subagents are cheaper; they cannot give reviewers a different sandbox than the builder, and per-role structured output/images are not documented for them. External `codex exec` keeps per-role model, effort, sandbox, schema and token accounting. Skills are useful to move rarely-needed role guidance out of every prompt.

## 6. Images

- Patch models: tokens = ceil(w/32) x ceil(h/32) x 1.2; `high` caps at 2,500 patches (1024x1024 ≈ 1,229 tokens, 2048x2048 -> 3,000); `auto` = `original` on gpt-6-astra (keeps native size up to 30,000 patches); `low` ≤512x512. gpt-6.2/6.1/6-luna are not in the table. https://developers.openai.com/api/docs/guides/images-vision
- Codex image util: `HIGH_DETAIL` = max side 2048, 2,500 patches; `ORIGINAL_DETAIL` = 6000 / 10,000; `ResizeToFit` caps side at 2048. Which mode `-i` uses is not documented. https://raw.githubusercontent.com/openai/codex/main/codex-rs/utils/image/src/lib.rs ; local catalog shows `supports_image_detail_original: true` for these models.
- Cost is pixels, not file size; one tall sheet costs about the same as the same pixels split, but a sheet taller than 2048 px or over 2,500 patches may be downscaled (text becomes unreadable). Prefer several images ≤ ~1280x1280, crop to relevant regions, downscale. Secondary: https://codenote.net/en/posts/reduce-image-context-cost-codex/
- Images stay in history and are re-sent every turn (cached if unchanged).

## 7. Plan limits

- Plus / Business local messages per 5h: 6.2 Astra 6-50, 6.2 Sol 17-180, 6.1 Terra 35-285, 6 Luna 350-3,000. Pro has no 5-hour limit; weekly limits may apply (numbers not published). Usage depends on model, context size, reasoning, tools, caching; each MCP server adds context; a typical Sol task ≈ 2-15 credits. Tips: precise prompts, only relevant files, short AGENTS.md, disable unused MCP, smaller models, check `/status`. Codex and ChatGPT Work share usage. https://learn.chatgpt.com/codex/pricing ; https://learn.chatgpt.com/docs/whats-new/gpt-62-astra-sol

## 8. Hooks

- Enabled by default (`[features] hooks`; registry: Stable). Events: `SessionStart`, `UserPromptSubmit`, `PreToolUse`, `PermissionRequest`, `PostToolUse`, `PreCompact`, `PostCompact`, `Stop`, `SubagentStart/Stop`, `PreModelRequest`, `PostModelRequest`, `Interrupt`, `SessionEnd`. Config: `$CODEX_HOME/hooks.json`, trusted `.codex/hooks.json`, or `[hooks]` in config.toml. `Stop` with `"decision":"block"` + `reason` forces continuation (check `stop_hook_active` to avoid loops); `PostToolUse` block replaces tool output with feedback; `SessionStart` can add context. Only `command`/`mcp_tool` handlers run; non-managed hooks must be trusted via `/hooks`; output >~2,500 tokens spills to disk. Docs do not say whether hooks run under `codex exec`. https://learn.chatgpt.com/codex/hooks

## Recommendations for our orchestrator (prioritized)

1. Shared-context fork: run one read-only "context" exec (same model, effort, schema as reviewers) that loads the brief/diff/files, then `codex exec fork <id> "<role prompt>"` per reviewer. Each reviewer reuses a cached prefix instead of re-exploring. Verify `fork` exists in your CLI version first (`codex exec fork --help`).
2. Keep the fat-prompt approach, but order it for cache: identical static block first (project facts, rules, schema description) shared verbatim by all reviewers, then role text, then per-run data (diff, screenshots) last. Use one review schema and one effort for all reviewers - schema, effort, model and verbosity changes break the cache.
3. Model routing: reviewers on gpt-6.1-terra (half Sol's price, "visual understanding") or gpt-6-luna for checklist/JSON-extraction reviews at high effort; keep Sol (or Astra only for hard bugs) for planner/builder. A/B on a few runs.
4. Lower effort where possible: reviewers `low`/`medium`; set `model_reasoning_summary="none"`, `model_verbosity="low"`; tell reviewers what counts as done instead of "be thorough".
5. Reviewer config: `web_search="disabled"`, `--ephemeral`, `tool_output_token_limit` small (e.g. 2000-4000), `model_context_window=272000` or `model_auto_compact_token_limit` below 272K to avoid long-context pricing on Sol.
6. Point `CODEX_HOME` (with a copy of auth) to a lean dir, or trim `~/.codex/AGENTS.md` (4 KB) - it is sent on every call; it is not covered by `--ignore-user-config`.
7. Screenshots: several crops ≤1280 px per side instead of a tall contact sheet; never exceed 2048 px per side.
8. Budget on credits, not tokens: weight `--json` usage by the per-model credit table (input, cached, output, reasoning), since cached tokens are 5% and output dominates.
9. Hooks: a `Stop` hook running lint/tests and blocking with the failure as `reason` can replace a separate fix-loop exec for the builder - test that hooks fire under `codex exec` first.
10. Don't migrate to native subagents for cost; consider skills only to slim rarely-used role guidance.
