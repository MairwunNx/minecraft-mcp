---
id: TASK-3.5
title: 'Фичи: инструменты сервера, миров, блоков и существ'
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
ordinal: 3400
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Первая половина инструментов: группы `server`, `worlds`, `blocks`, `entities`. По FAA каждый инструмент — своя фича `features/<имя-инструмента>/`: действие с явными зависимостями и тонкая MCP-регистрация (схема, описание, `scope`, `effect`, `untrusted`) вместо HTTP-обработчика. Сейчас тесты этих инструментов сквозные, через `MockWorldApi`; FAA хочет у действия юнит-тест с самописным фейком.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Каждый инструмент этих групп — своя фича с действием и MCP-регистрацией, фича не импортирует другую
- [ ] #2 У каждого действия юнит-тест с фейком, без MockWorldApi
- [ ] #3 Имена, схемы, описания, scope и effect инструментов совпадают с прежними (тест сверяет tools/list до и после)
<!-- AC:END -->
