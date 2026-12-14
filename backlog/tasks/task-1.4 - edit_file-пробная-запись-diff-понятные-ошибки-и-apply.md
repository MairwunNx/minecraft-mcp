---
id: TASK-1.4
title: 'edit_file: пробная запись, diff, понятные ошибки и apply'
status: To Do
assignee: []
created_date: '2026-12-14T16:42:37Z'
updated_date: '2026-12-14T18:13:02Z'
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
- [ ] #1 dryRun возвращает diff и ничего не пишет, запись возвращает diff и строку Apply
- [ ] #2 Ошибки синтаксиса и ненайденного oldText показывают фрагмент с номерами строк и причину
- [ ] #3 Тесты, вики (Tools) и CHANGELOG.md обновлены
- [ ] #4 Строка Apply строится из поля apply ответа WorldAPI: none — без строки, command — run "<command>" через run_command, restart — restart_server; без apply — текст note WorldAPI
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- Контракт apply готов в WorldAPI (TASK-1.7 там, 2026-12-14): FileWritten.apply = {how: "none" | "command" | "restart", command?, reason}, приходит и при dryRun; без правила поля нет, тогда note — короткая подсказка платформы. command — консольная команда без слэша: minecraft:reload для датапаков, reload-команда плагина или мода (plan reload, chunky reload). reason — одно предложение, его можно показать агенту. Описано на странице вики WorldAPI API-Files, раздел «How a change takes effect». Типы появятся после npm run generate из TASK-1.1.
<!-- SECTION:NOTES:END -->
