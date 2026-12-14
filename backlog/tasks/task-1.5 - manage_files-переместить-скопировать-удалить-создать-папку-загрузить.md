---
id: TASK-1.5
title: 'manage_files: переместить, скопировать, удалить, создать папку, загрузить'
status: To Do
assignee: []
created_date: '2026-12-14T16:42:37Z'
labels:
  - files
milestone: m-0
dependencies:
  - TASK-1.3
parent_task_id: TASK-1
priority: high
type: feature
ordinal: 1500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Удалять, переименовывать, перемещать и загружать файлы — это новый инструмент. В `edit_file` эти поля раздули бы его схему и смешали бы правку содержимого с операциями над файлами. Нужны WorldAPI TASK-1.8 и TASK-1.10.

## Что сделать

- **`manage_files`** (`files:write`, `destructive`): `operations: [{op, path, to?, overwrite?, recursive?, from?, extract?}]`, где `op` — `move`, `copy`, `delete`, `mkdir` или `upload`.
- **upload:** `from: {url}` идёт в `/files/fetch` (например, jar с Modrinth). `from: {localPath}` — потоком с диска агента в `/files/upload`, по правилам путей из TASK-1.3. Текст сюда не входит: его пишет `edit_file` через `content`.
- **Порядок и остановка** на первой ошибке — через `inOrder` из `common.ts`. Подряд идущие move, copy, delete и mkdir уходят одним `/files/operations`, загрузки — отдельными вызовами на своём месте.
- **Ответ — текстом,** строка на операцию, плюс `Apply: …`, где он есть.
- **Описание:** перед удалением, заменой и установкой jar — подтверждение у человека. jar и другие программы требуют `host:execute`.
- **Счёт инструментов** растёт на один — учесть в README (TASK-1.9).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 manage_files выполняет move, copy, delete, mkdir и upload по порядку и останавливается на первой ошибке
- [ ] #2 upload из localPath идёт потоком, upload из url — через /files/fetch
- [ ] #3 Тесты на моках, вики (Tools) и CHANGELOG.md обновлены
<!-- AC:END -->
