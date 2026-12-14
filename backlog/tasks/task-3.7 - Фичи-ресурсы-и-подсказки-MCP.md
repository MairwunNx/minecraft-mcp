---
id: TASK-3.7
title: 'Фичи: ресурсы и подсказки MCP'
status: To Do
assignee: []
created_date: '2026-12-14T22:28:26Z'
labels:
  - faa
milestone: m-2
dependencies:
  - TASK-3.3
parent_task_id: TASK-3
priority: medium
type: chore
ordinal: 3600
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Кроме инструментов сервер отдаёт ресурсы (`src/resources.ts`: status, players online, events, console, openapi, гайды) и подсказки (`src/prompts.ts`). Для FAA это тоже сценарии со своими триггерами. Ресурсы с игровым текстом должны остаться в ограде, и ресурсы должны по-прежнему включаться и выключаться вслед за правами токена.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Ресурсы и подсказки разложены по фичам, корневых resources.ts и prompts.ts нет
- [ ] #2 Ограда game-data и переключение по правам у ресурсов покрыты тестами и работают как раньше
<!-- AC:END -->
