---
id: TASK-3.3
title: Слои app и shared и контейнер typed-inject
status: To Do
assignee: []
created_date: '2026-12-14T22:28:25Z'
labels:
  - faa
milestone: m-2
dependencies:
  - TASK-3.2
parent_task_id: TASK-3
priority: medium
type: chore
ordinal: 3200
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Основа миграции: появляются слои `app/`, `features/`, `entities/`, `shared/`, и `app/` собирает зависимости через typed-inject, как в `examples/ts-bun` FAA (позиционные параметры и `inject … as const`, не `(deps: Deps) =>`). Сейчас сборка разбросана по `index.ts` и `buildServer` в `server.ts`, а инфраструктура лежит рядом в корне `src/`. Особенности, которые нельзя потерять: `config.url` и `config.token` читаются при каждом вызове (в одиночной игре мир меняется), `Permissions` один на все сессии, а по HTTP у каждой сессии свой `McpServer` — это состояние сессии, место ему в дочернем инжекторе, а не в переменной модуля.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 src/ разложен на app, features, entities и shared, импорты идут только вниз
- [ ] #2 app/ собирает граф через typed-inject, typecheck проверяет его целиком
- [ ] #3 Каждая HTTP-сессия получает свой McpServer из дочернего инжектора, общий Permissions остаётся одним
- [ ] #4 Все тесты зелёные без изменения ожидаемого поведения
<!-- AC:END -->
