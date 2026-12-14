---
id: TASK-3
title: 'Эпик: миграция на Feature-Action Architecture'
status: To Do
assignee: []
created_date: '2026-12-14T22:28:25Z'
labels:
  - epic
  - faa
milestone: m-2
dependencies: []
priority: medium
type: chore
ordinal: 3000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
minecraft-mcp вырос до 50 инструментов, но они лежат группами в `src/tools/*.ts` (в `server.ts` — 13 инструментов на 399 строк), а действие и MCP-регистрация слиты в одном замыкании `run`. Корень `src/` смешивает сборку приложения (`index.ts`, `server.ts`, `http.ts`) с инфраструктурой (`client.ts`, `config.ts`, `local.ts`, `scopes.ts`, `events.ts`). Зависимости приходят одним объектом `Context`, а тесты почти все сквозные, через `MockWorldApi`. Владелец хочет перевести проект на Feature-Action Architecture (FAA), свою архитектуру: https://github.com/MairwunNx/Feature-Action-Architecture, локально `~/c/personal/Feature-Action-Architecture`, руководство — в её вики.

## Пожелания владельца (14.12.2026)

- FAA с DI, как в официальной документации: для TypeScript это typed-inject (вики FAA, Dependency-injection), образец — `examples/ts-bun`.
- Красивые небольшие файлы, стиль и границы — через Biome.
- Попутно найти, что можно выиграть по производительности.
- FAA подключается так, как велит официальная документация (`SETUP.md` → навык `faa-setup`), а не по памяти.
- Последний шаг — minecraft-mcp появляется в README FAA среди проектов, которые её реализуют.

## Общее для подзадач

- Поведение для пользователя не меняется: те же инструменты, схемы, описания, права, `effect`, ограда `<game-data>` и правила из CLAUDE.md («Rules that keep it working»). Каждая подзадача держит `npm run lint`, `npm run typecheck`, `npm test` и `npm run build` зелёными и проверяет себя через `faa-review`.
- Эпик начинается после релизов 5.2.0 и 5.3.0: их задачи двигают те же файлы.
- Отступления от правил FAA — только помеченные `FAA exception`, как в вики FAA (Tradeoffs).
- Раздел вики для разработчиков (Architecture, Development) и таблица «How it fits together» в CLAUDE.md обновляются вместе с кодом.
<!-- SECTION:DESCRIPTION:END -->
