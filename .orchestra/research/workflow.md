# Как организована работа и почему

31 декабря 2026. Источники открыты в этот день, если не указано иное.

| Решение | Почему | Источник |
|---|---|---|
| Очередь в GitHub Issues вместо файла доски | не нужен коммит в `main` на каждую перестановку, видно с телефона, есть история | распространённая схема, [обзор оркестраторов](https://www.augmentcode.com/tools/open-source-agent-orchestrators) (по выдаче поиска) |
| Три слота на человека | больше агентов дают больше конфликтов, узкое место это ревью | [опыт 371 worktree](https://levelup.gitconnected.com/what-371-git-worktrees-taught-me-about-multi-agent-ai-36d4d61acfb5) (по выдаче поиска), zcash |
| Свои порты у слота | worktree разделяет файлы, но не порты | [там же и в других отчётах](https://www.mindstudio.ai/blog/parallel-ai-coding-agents-git-worktrees) (по выдаче поиска) |
| Monitor и ежечасная задача приложения | Monitor умирает вместе с сессией; задача приложения запускается, пока оно открыто, и догоняет пропуск | [задачи приложения](https://code.claude.com/docs/en/desktop-scheduled-tasks), [расписания сессии](https://code.claude.com/docs/en/scheduled-tasks) |
| Автор экрана себя не оценивает, уровень задан образцами, до кода есть договор | агент завышает оценку своей работе; образцы уменьшают разброс | [Anthropic, harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps) |
| Запреты в хуках, а не только в `CLAUDE.md` | `CLAUDE.md` это совет, хук это преграда | [память Claude Code](https://code.claude.com/docs/en/memory) |
| Задачи только от владельца, комментарии только от участников | в публичном репозитории чужой issue может управлять агентом | [CSA](https://labs.cloudsecurityalliance.org/research/csa-research-note-ai-coding-agent-ci-prompt-injection-202608/) (по выдаче поиска) |

## Что отклонили

- **Agent teams**: экспериментальные и живут внутри одной сессии, работа двух аккаунтов не описана.
- **Облачный запуск по событию issue**: не зависит от сна компьютера, но это research preview, нужен GitHub App, и у триггера не описан фильтр по автору. Запасной вариант, если компьютер Аскара часто выключен.
- **Claude в GitHub Actions**: нужен токен в секретах репозитория, а issue публичные.
