---
id: TASK-1.3
title: 'read_file: любые файлы и скачивание к агенту (saveTo)'
status: To Do
assignee: []
created_date: '2026-12-14T16:42:37Z'
labels:
  - files
milestone: m-0
dependencies:
  - TASK-1.1
parent_task_id: TASK-1
priority: high
type: feature
ordinal: 1300
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Владелец хочет, чтобы агент быстро забирал к себе файл или целую папку архивом. Через контекст это дорого, поэтому файл идёт прямо на диск рядом с агентом, а в ответ — только путь. Нужны WorldAPI TASK-1.1 и TASK-1.9.

## Что сделать

- **Бинарный файл:** вместо ошибки — короткий ответ «binary, 1.2 MB: read it with saveTo».
- **`saveTo`** — локальный путь. Один файл сохраняется как есть. Папка или `paths` (несколько путей) — zip из `/files/download`. С `extract: true` zip распаковывается в папку `saveTo`: библиотеку (`fflate` или `yauzl`) выбрать по размеру и поддержке потоков, с защитой от zip slip. Ответ: локальный путь, размер, sha256, число файлов, без содержимого.
- **Правила путей** — из эпика: stdio — любой путь, по HTTP — только внутри `MCP_FILES_DIR` (новая переменная в `src/config.ts`), без неё `saveTo` выключен с объяснением. Существующий файл не перезаписывается без `overwrite: true`.
- **Поток на диск** без чтения в память. 413 `too_large` WorldAPI — понятным текстом.
- **Эффект остаётся `read`:** сервер не меняется. Описание говорит, что `saveTo` пишет на диск агента.
- SNBT (WorldAPI TASK-1.13) приходит как обычный текст и отдельной работы не требует.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 read_file на бинарный файл отвечает коротко и предлагает saveTo
- [ ] #2 saveTo сохраняет файл байт в байт и папку zip-архивом, extract распаковывает его без zip slip
- [ ] #3 По HTTP без MCP_FILES_DIR saveTo выключен, с ней пути за её пределами отклоняются
- [ ] #4 Тесты, вики (Tools, Configuration, Security) и CHANGELOG.md обновлены
<!-- AC:END -->
