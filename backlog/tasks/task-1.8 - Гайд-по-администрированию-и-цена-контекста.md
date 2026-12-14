---
id: TASK-1.8
title: Гайд по администрированию и цена контекста
status: To Do
assignee: []
created_date: '2026-12-14T16:42:37Z'
labels:
  - context
milestone: m-0
dependencies:
  - TASK-1.2
  - TASK-1.3
  - TASK-1.4
  - TASK-1.5
  - TASK-1.6
  - TASK-1.7
parent_task_id: TASK-1
priority: medium
type: docs
ordinal: 1800
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Агент должен проходить сценарий целиком, не изобретая порядок каждый раз. Схемы при этом не должны заметно вырасти.

## Что сделать

- **Гайд в `src/guides.ts`** «change something on the server»: найти (`list_files` с `grep`) → прочитать место → `edit_file` с `dryRun` → показать diff и спросить → записать → `Apply` (команда или `restart_server` с `wait`) → проверить `startup`. Второй сценарий — установка плагина: найти на Modrinth → спросить → `manage_files` upload по url → перезапуск. Описания инструментов ссылаются на гайд одной фразой.
- **Если есть подходящий MCP prompt** (`src/prompts.ts`) — добавить сценарий и туда.
- **Замер `tools/list`** до эпика (на коммите до TASK-1.1) и после: токены всех схем с полными правами и с `viewer`, через ctxray владельца или токенайзер. Цифры — в notes. Если прирост больше 15%, сократить описания.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Гайд описывает правку настройки и установку плагина, описания инструментов ссылаются на него
- [ ] #2 Замер tools/list до и после записан в notes, прирост не больше 15% или объяснён
<!-- AC:END -->
