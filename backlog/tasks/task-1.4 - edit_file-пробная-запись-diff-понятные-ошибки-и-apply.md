---
id: TASK-1.4
title: 'edit_file: пробная запись, diff, понятные ошибки и apply'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-14T16:42:37Z'
updated_date: '2026-12-14T22:57:06Z'
labels:
  - files
milestone: m-0
dependencies:
  - TASK-1.1
parent_task_id: TASK-1
priority: high
type: feature
ordinal: 1400
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
После правки агент видит, что получилось, а до неё показывает человеку diff. Нужны WorldAPI TASK-1.4–1.7.

## Что сделать

- **Поля:** `dryRun`, `force`, `createFolders`. `content` пишет файл с любым расширением.
- **Ответ — текстом:** заголовок `plugins/X/config.yml: +3 −1, sha256 …`, затем diff как есть. Строка `Apply: run "lp reload"` или `Apply: restart the server` — или ничего, если применять не нужно.
- **Ошибки `invalid_syntax`, `edit_not_found`, `edit_not_unique`** — читаемым текстом с фрагментом, номерами строк и причиной из деталей WorldAPI, а не сырым JSON. Фрагмент — текст файла, значит его надо огородить как данные (проверить, что ограда ошибок из 5.1.1 это покрывает).
- **Описание:** «Show the user the dryRun diff and get a yes, then write» — коротко, без повтора правил из гайда.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 dryRun возвращает diff и ничего не пишет, запись возвращает diff и строку Apply
- [x] #2 Ошибки синтаксиса и ненайденного oldText показывают фрагмент с номерами строк и причину
- [x] #3 Тесты, вики (Tools) и CHANGELOG.md обновлены
- [x] #4 Строка Apply строится из поля apply ответа WorldAPI: none — без строки, command — run "<command>" через run_command, restart — restart_server; без apply — текст note WorldAPI
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. WorldApiError несёт детали ошибки WorldAPI (syntax, edit), unwrap их передаёт.
2. edit_file: поля dryRun, force, createFolders (только с content), описание «Show the user the dryRun diff and get a yes, then write», content — любой текстовый файл; WRITES по openapi 4.9.0 (ops.json и списки идут через сервер).
3. Ответ записи текстом: заголовок «path: +N −M, sha256 …» (dry run, new file), diff как есть, предупреждения, обрезка diff, строка Apply из apply (none — нет строки, command — run "<cmd>" with run_command, restart — restart_server, без apply — note).
4. Ошибки: invalid_syntax дополняется пронумерованным фрагментом из error.syntax.context с кареткой под колонкой; edit_not_found — фрагмент closest, если его нет в сообщении. edit_file — untrusted, так что diff и фрагменты в ограде; подсказки, что делать дальше, — снаружи (NEXT в tool.ts).
5. Тесты на форматирование, dryRun/force/createFolders, ошибки и ограду; вики Tools, CHANGELOG 5.2.0.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- Контракт apply готов в WorldAPI (TASK-1.7 там, 2026-12-14): FileWritten.apply = {how: "none" | "command" | "restart", command?, reason}, приходит и при dryRun; без правила поля нет, тогда note — короткая подсказка платформы. command — консольная команда без слэша: minecraft:reload для датапаков, reload-команда плагина или мода (plan reload, chunky reload). reason — одно предложение, его можно показать агенту. Описано на странице вики WorldAPI API-Files, раздел «How a change takes effect». Типы появятся после npm run generate из TASK-1.1.

Проверено по коду WorldAPI (Apply.kt, ConfigValues.kt, FileRoutes.checkSyntax) и docs/openapi.json; apply, syntax, edit и createFolders есть уже в v4.9.0, MIN_WORLDAPI не меняется. Сообщение edit_not_found у WorldAPI уже несёт ближайшие строки, поэтому closest добавляется, только если его там нет; у invalid_syntax фрагмента в сообщении нет, он берётся из error.syntax.context с кареткой под колонкой. edit_file стал untrusted: diff и фрагменты цитируют файл, ограда покрывает и ответ, и ошибки (WorldApiError фенсится всегда), подсказки что делать дальше — снаружи. Описание WRITES поправлено по openapi: ops.json и списки пишутся через сервер. lint, typecheck, 179 тестов, build — зелёные; live-check не гонял: записи требуют files:write, а токен Moonlands read-only.

Решение владельца (2026-12-14): строка Apply остаётся внутри ограды game-data вместе с diff — в причину попадает имя стороннего плагина.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
edit_file принимает dryRun, force и createFolders, content пишет текстовый файл с любым именем. Ответ записи — текст: заголовок «path: +N −M, sha256 …» (с пометкой dry run или new file), diff WorldAPI как есть, предупреждения и строка Apply из apply: command — run "<cmd>" with run_command, restart — restart_server, none — без строки, без apply — note. Ошибки invalid_syntax показывают пронумерованные строки с кареткой, edit_not_found — ближайшие строки, edit_not_unique — номера строк; всё в ограде game-data, подсказки следующего шага (NEXT) снаружи. WorldApiError несёт детали ошибки WorldAPI. Тесты на формат, поля, ошибки и ограду; вики Tools и CHANGELOG 5.2.0 обновлены. Риск: строка Apply внутри ограды, агент читает её как данные — это осознанно, причина и имя плагина приходят из WorldAPI.
<!-- SECTION:FINAL_SUMMARY:END -->
