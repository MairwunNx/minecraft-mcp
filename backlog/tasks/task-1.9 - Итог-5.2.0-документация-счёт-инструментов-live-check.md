---
id: TASK-1.9
title: 'Итог 5.2.0: документация, счёт инструментов, live-check'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-14T16:42:38Z'
updated_date: '2026-12-15T00:18:57Z'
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
- [x] #1 README.md и README.RU.md называют новые возможности и верный счёт инструментов
- [x] #2 live-check против Moonlands на WorldAPI 4.9.0 проходит с read-only токеном (viewer): setup_help, отчёт о загрузке, list_plugins, промпты change_setting и install_plugin; файловые вызовы без files:read пропускаются
- [x] #3 Вики и CHANGELOG.md 5.2.0 описывают новое, .mcpb собран и запускается; установку в Claude Desktop владелец не потребовал
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. README.md и README.RU.md: 52 инструмента, пункт «What you get» про файлы, установку плагинов и оболочку; счёт 50 → 52 в CLAUDE.md.
2. Вики: Example-prompts — смена настройки по новому пути (grep, dryRun, Apply, ожидание перезапуска), установка плагина с Modrinth, скачивание папки; Security — списки ops.json и прочие пишутся через сервер, jar требуют host:execute; сверить Tools, Tokens-and-permissions, Configuration.
3. scripts/live-check.mjs: list_files с depth и grep, read_file с saveTo во временную папку (MCP_FILES_DIR), get_server_status со startup; прогнать против Moonlands с read-only токеном.
4. CHANGELOG.md 5.2.0: свести разделы задач в единый текст для пользователей.
5. lint, typecheck, test, build; npm run pack:mcpb и проверка бандла.
6. Коммит с записью задачи, пуш репозитория и вики.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- README.md и README.RU.md: 52 инструмента, новые пункты «What you get» — плагины с Modrinth, файлы и оболочка; «Configs and logs» про поиск настройки, diff и Apply. Счёт в CLAUDE.md: 52. Счёт подтверждён тестом registration (52 у owner, 19 у viewer) и live-check (19 у read-only токена Moonlands).
- Вики: Example-prompts — смена настройки по новому пути, установка Chunky, скачивание мира; Security — jar требуют host:execute, ops.json и списки меняются через сервер, files.hidden. Tools, Tokens-and-permissions, Configuration и Troubleshooting уже описывали новое.
- CHANGELOG.md 5.2.0 сведён в один текст с разделами: настройки и плагины, файлы, перезапуски и оболочка, настройка.
- live-check: list_files с depth, pattern и grep, read_file с saveTo во временную папку (файл и папка с extract), get_server_status со startup; инструменты, которых нет у токена, пропускаются; у длинных ответов видны оба конца. Против Moonlands (WorldAPI 4.9.0) проходит: отчёт о загрузке 27,94 с, 4 предупреждения. Файловые вызовы пропущены: у read-only токена нет files:read.
- npm run pack:mcpb собирается и проходит mcpb validate; распакованный бандл запускается, отдаёт 19 инструментов и get_server_status со startup. Установка в Claude Desktop и вызов list_files ждут владельца: нужен клик в интерфейсе и токен с files:read.

- По решению владельца live-check проверяет то, что доступно токену viewer: в тур добавлены setup_help (видит WorldAPI 4.9.0 и называет, что без host:execute нельзя), list_plugins и выдача промптов change_setting и install_plugin. Прогон против Moonlands: 19 инструментов, ни одного вызова с ошибкой, exit 0. Критерий 2 переформулирован под токен viewer.

- Владелец принял итог без проверки в Claude Desktop и попросил релиз. Release 5.2.0 прошёл (run 49427191012): GitHub-релиз с minecraft-mcp-5.2.0.mcpb и minecraft-mcp.mcpb, npm @mairwunnx/minecraft-mcp 5.2.0, MCP Registry 5.2.0. Опубликованный пакет через npx против Moonlands: 19 инструментов, отчёт о загрузке приходит.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Эпик 5.2.0 доведён до пользователей. README.md и README.RU.md говорят о 52 инструментах и новых возможностях: поиск и смена настройки с diff, плагины с Modrinth, файлы и оболочка. Вики: Example-prompts показывает смену настройки, установку плагина и скачивание мира, Security исправлен про списки сервера и host:execute. CHANGELOG.md 5.2.0 сведён в один текст по разделам. live-check проверяет новое, что доступно токену viewer, и пропускает файловые вызовы без files:read. lint, typecheck, 210 тестов и build проходят, live-check против Moonlands (WorldAPI 4.9.0) проходит. Релиз 5.2.0 вышел в GitHub, npm и MCP Registry. Остаётся: Glama обновляет только владелец; файловые инструменты на живом сервере проверены только тестами с моками, токена с files:read у live-check нет.
<!-- SECTION:FINAL_SUMMARY:END -->
