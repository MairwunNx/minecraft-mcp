---
id: TASK-1.1
title: Клиент WorldAPI 4.9.0 и разрешение host:execute
status: Done
assignee:
  - '@claude'
created_date: '2026-12-14T16:42:37Z'
updated_date: '2026-12-14T22:23:47Z'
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
- [x] #1 npm run generate на openapi.json WorldAPI 4.9.0, lint, typecheck и тесты зелёные
- [x] #2 host:execute распознаётся, setup_help объясняет его и shell.enabled
- [x] #3 MIN_WORLDAPI = 4.9.0, при старом WorldAPI пользователь видит, что обновить
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. npm run generate на docs/openapi.json WorldAPI 4.9.0 (совпадает с тегом v4.9.0), typecheck.
2. scopes.ts: host:execute в PERMISSIONS, LOCAL и ADMIN без него (у admin его нет), MISSING объясняет, что он только у owner.
3. setup.ts: шаг про host:execute (оболочка, jar и другие программы) и, когда он есть, GET /server/shell: при enabled=false — как включить shell.enabled на хосте. Ссылка на обновление WorldAPI по платформе.
4. tool.ts: подсказки вне ограды для shell_disabled, binary_file, invalid_syntax, file_exists, too_large, in_use; для not_found, method_not_allowed и invalid_body — что WorldAPI может быть старше MIN_WORLDAPI и setup_help это проверит.
5. version.ts: MIN_WORLDAPI = 4.9.0; устаревший WorldAPI при старте попадает и в instructions, а не только в stderr.
6. Тесты: моки /server/shell, подсказки ошибок, setup_help с host:execute и outdated.
7. Вики (Tools/Tokens-and-permissions/Troubleshooting), CHANGELOG.md, lint/typecheck/test/build.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Клиент сгенерирован с docs/openapi.json WorldAPI, совпадающего с тегом v4.9.0 (102 пути); typecheck прошёл без правок.
Старый WorldAPI отвечает на новый эндпоинт not_found «No such endpoint» (405 method_not_allowed), на новое поле — invalid_body «unknown key» (ApiJson ignoreUnknownKeys=false). На эти ответы tool.ts добавляет подсказку про MIN_WORLDAPI и setup_help; при старте версия старше минимума попадает в instructions, раньше она шла только в stderr.
setup_help: шаг про host:execute и shell.enabled показывается токенам с server:console без host:execute; с host:execute — GET /server/shell и, при enabled=false, как включить. В одиночной игре шагов про оболочку нет. Ссылка на обновление — jar своей платформы.
Проверка: lint, typecheck, 146 тестов, build; live-check против Moonlands (WorldAPI 4.9.0) и setup_help вживую — state ready.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Клиент WorldAPI перегенерирован под 4.9.0, MIN_WORLDAPI = 4.9.0. host:execute в PERMISSIONS (LOCAL и admin без него) и в MISSING. setup_help объясняет host:execute и shell.enabled, проверяет GET /server/shell и даёт ссылку на jar своей платформы при старом WorldAPI. Ошибки shell_disabled, binary_file, invalid_syntax, file_exists, too_large, in_use заканчиваются подсказкой вне ограды; not_found/method_not_allowed/invalid_body от старого WorldAPI ведут к setup_help, а устаревшая версия попадает в instructions сессии. Тесты на подсказки, setup_help с моком /server/shell и instructions; вики (Tokens-and-permissions, Troubleshooting, Tools, Configuration, Installation, Singleplayer), README, manifest и CHANGELOG 5.2.0 обновлены. Проверено: lint, typecheck, test, build, live-check Moonlands.
<!-- SECTION:FINAL_SUMMARY:END -->
