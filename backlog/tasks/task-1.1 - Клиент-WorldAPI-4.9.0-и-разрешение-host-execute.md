---
id: TASK-1.1
title: Клиент WorldAPI 4.9.0 и разрешение host:execute
status: To Do
assignee: []
created_date: '2026-12-14T16:42:37Z'
updated_date: '2026-12-14T22:11:33Z'
labels:
  - worldapi
milestone: m-0
dependencies: []
parent_task_id: TASK-1
priority: high
type: chore
ordinal: 1100
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Основа для остальных подзадач: сгенерированный клиент знает новые эндпоинты, а `Permissions` — новое разрешение. Начинать, когда в WorldAPI сделана TASK-1.1. Потом повторять `npm run generate` после каждой новой задачи WorldAPI.

## Что сделать

- **`npm run generate`** и исправить то, что сломал typecheck.
- **`host:execute`** в `src/scopes.ts`. В `setup_help` (`src/setup.ts`, `diagnose`): если нет `run_shell` или загрузка jar отвечает `missing_scope`, объяснить, что нужно разрешение `host:execute`, а для оболочки ещё и `shell.enabled: true` в config.yml WorldAPI на хосте. Новые коды ошибок `shell_disabled`, `binary_file`, `invalid_syntax`, `file_exists`, `too_large`, `in_use` — понятным текстом.
- **`MIN_WORLDAPI` в `src/version.ts` → 4.9.0.** Проверить, как минимальная версия сейчас доходит до пользователя при старом WorldAPI, и чтобы новые поля не ломали работу со старым так, чтобы непонятно было, что делать.
- **Моки** новых эндпоинтов в тестах.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 npm run generate на openapi.json WorldAPI 4.9.0, lint, typecheck и тесты зелёные
- [ ] #2 host:execute распознаётся, setup_help объясняет его и shell.enabled
- [ ] #3 MIN_WORLDAPI = 4.9.0, при старом WorldAPI пользователь видит, что обновить
<!-- AC:END -->
