---
id: TASK-3.4
title: 'Сущности: общие разборы и форматтеры'
status: To Do
assignee: []
created_date: '2026-12-14T22:28:25Z'
labels:
  - faa
milestone: m-2
dependencies:
  - TASK-3.3
parent_task_id: TASK-3
priority: medium
type: chore
ordinal: 3300
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
В `src/tools/common.ts` лежат схемы и форматтеры, которые нужны многим инструментам: `player`, `world`, `location`, `item`, `ITEM_DETAIL`, `segment`, `cursor`, `each`, `parts`, `inOrder`. По правилам FAA то, что говорит языком предметной области и нужно двум и больше фичам, живёт в `entities/{name}/lib/`, а технические помощники без доменных слов — в `shared/lib/`. Роль DAL играет сгенерированный клиент WorldAPI.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 tools/common.ts разобран: доменное — в entities/*/lib, техническое — в shared/lib
- [ ] #2 Сущность не импортирует другую сущность
- [ ] #3 Правила segment (отказ от . и ..) и ограды game-data покрыты тестами на новом месте
<!-- AC:END -->
