---
id: TASK-1.9
title: 'Итог 5.2.0: документация, счёт инструментов, live-check'
status: To Do
assignee: []
created_date: '2026-12-14T16:42:38Z'
updated_date: '2026-12-14T22:11:34Z'
labels:
  - docs
milestone: m-0
dependencies:
  - TASK-1.1
  - TASK-1.2
  - TASK-1.3
  - TASK-1.4
  - TASK-1.5
  - TASK-1.6
  - TASK-1.7
  - TASK-1.8
parent_task_id: TASK-1
priority: medium
type: chore
ordinal: 1900
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Закрыть эпик: README, вики и live-check соответствуют новому. Релиз — только по просьбе владельца, после релиза WorldAPI 4.9.0.

## Что сделать

- **README.md и README.RU.md:** «What you get» про файлы и оболочку, счёт инструментов 50 → 52 с полными правами. У `viewer` — 19, проверить.
- **Вики:** сверить Tools, Tokens-and-permissions (`host:execute`), Configuration (`MCP_FILES_DIR`), Security (локальные файлы, оболочка), Example-prompts (найти и поменять настройку, поставить плагин, скачать папку).
- **`scripts/live-check.mjs`:** только чтение, против Moonlands после выхода 4.9.0. `list_files` с `depth` и `grep`, `read_file` с `saveTo` во временную папку, `get_server_status` со `startup`.
- **CHANGELOG.md:** раздел 5.2.0 — единый текст для пользователей.
- **`npm run pack:mcpb`,** установить `.mcpb` в Claude Desktop и вызвать `list_files`.
- После релиза — напомнить владельцу про Glama.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 README.md и README.RU.md называют новые возможности и верный счёт инструментов
- [ ] #2 live-check против Moonlands на WorldAPI 4.9.0 проходит
- [ ] #3 Вики и CHANGELOG.md 5.2.0 описывают новое, .mcpb проверен в Claude Desktop
<!-- AC:END -->
