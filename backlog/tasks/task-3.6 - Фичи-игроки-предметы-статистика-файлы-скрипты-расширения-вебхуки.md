---
id: TASK-3.6
title: 'Фичи: игроки, предметы, статистика, файлы, скрипты, расширения, вебхуки'
status: To Do
assignee: []
created_date: '2026-12-14T22:28:26Z'
labels:
  - faa
milestone: m-2
dependencies:
  - TASK-3.4
parent_task_id: TASK-3
priority: medium
type: chore
ordinal: 3500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Вторая половина инструментов: группы `players`, `items`, `stats`, `files`, `scripts`, `extensions`, `webhooks`, и `setup_help` (`src/setup.ts`). Правила те же, что у первой половины. `setup_help` сейчас лежит в корне и импортируется из `tools/server.ts` — у него своя фича.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Каждый инструмент этих групп и setup_help — своя фича с действием и MCP-регистрацией
- [ ] #2 У каждого действия юнит-тест с фейком
- [ ] #3 Имена, схемы, описания, scope и effect совпадают с прежними, src/tools/ больше нет
<!-- AC:END -->
