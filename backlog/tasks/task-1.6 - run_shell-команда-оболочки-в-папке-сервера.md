---
id: TASK-1.6
title: 'run_shell: команда оболочки в папке сервера'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-14T16:42:37Z'
updated_date: '2026-12-14T23:32:53Z'
labels:
  - server
milestone: m-0
dependencies:
  - TASK-1.1
parent_task_id: TASK-1
priority: medium
type: feature
ordinal: 1600
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Владелец хочет, чтобы агент выполнял терминальную команду в корне папки игры. Нужна WorldAPI TASK-1.11. Новый инструмент оправдан: у него своё разрешение, и он виден только тем, у кого оно есть, поэтому остальным сессиям ничего не стоит.

## Что сделать

- **`run_shell`:** scope `host:execute`, `destructive`, `untrusted` (вывод — данные). Не в одиночной игре (`Where` в `src/server.ts`).
- **Поля:** `command`, `timeoutSeconds`. По умолчанию 50: клиенты на MCP SDK обрывают вызов на 60 с. Больше — только с progress-уведомлениями раз в 10 с, для клиентов, которые продлевают по ним таймаут. Проверить на Claude Code.
- **Ответ:** `exit 0, 1.2 s, sh` и вывод как есть, с пометкой, если WorldAPI его обрезал.
- **`shell_disabled`** → объяснение, как включить (через `setup_help`).
- **Описание:** сначала файловые инструменты и `run_command`. То, что меняет или удаляет, — с подтверждением человека.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 run_shell виден только с host:execute и не в одиночной игре
- [x] #2 Команда возвращает код выхода, время и вывод, shell_disabled объясняет, как включить
- [x] #3 Тесты, вики (Tools, Tokens-and-permissions, Security) и CHANGELOG.md обновлены
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. src/tool.ts: в extra инструмента — progress(), если клиент прислал progressToken (notifications/progress), иначе undefined.
2. src/tools/shell.ts: run_shell (host:execute, destructive, untrusted), поля command и timeoutSeconds (1–600, по умолчанию 50). Сначала GET /server/shell: enabled false — ошибка shell_disabled с подсказкой из NEXT, до команды. Больше 50 с без progressToken — отказ до запуска. С токеном — progress раз в 10 с. POST /server/shell с WAIT_HEADER на таймаут плюс запас и signal отмены. Ответ: «exit 0, 1.2 s, /bin/sh», пометка о таймауте и обрезке, затем вывод.
3. src/server.ts: shellTools только вне одиночной игры (where.local, side integrated).
4. Тесты: видимость по host:execute и Where, формат ответа, shell_disabled до POST, отказ без progress, progress-уведомления, таймаут, обрезка. Mock умеет отвечать с задержкой.
5. Проверка на Claude Code: собранный сервер против заглушки WorldAPI с ответом через 70 с.
6. Вики: Tools, Tokens-and-permissions, Security. CHANGELOG.md 5.2.0. CLAUDE.md: shell в таблице групп.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
WorldAPI 4.9.0 добавила GET /server/shell (host:execute): enabled, shell, defaultTimeoutSeconds, maxTimeoutSeconds, maxRunning. В этой задаче: npm run generate, чтобы клиент знал эндпоинт, и читать enabled — тогда run_shell объясняет выключенный shell.enabled до команды, а не после 403 shell_disabled. Решение владельца 2026-12-14: перегенерация идёт в рамках задач этого эпика.

Поведение сверено с кодом WorldAPI (ShellRoutes.kt, Shell.kt) и openapi.json: GET /server/shell (enabled), POST /server/shell {command, timeoutSeconds}, ответ shell, exitCode, output, durationMs, timedOut, truncated. Клиент уже знал эндпоинт: openapi/worldapi.json совпадает с docs/openapi.json WorldAPI, перегенерация не понадобилась.
Решения: run_shell в src/tools/shell.ts, регистрируется вне одиночной игры (where.local и side integrated). Сначала GET /server/shell: при enabled false — shell_disabled с подсказкой из NEXT, POST не уходит. timeoutSeconds 1–600, по умолчанию 50; больше 50 без progressToken — отказ до любых запросов. С progressToken — notifications/progress раз в 10 с (tool.ts даёт extra.progress всем инструментам). WAIT_HEADER — таймаут плюс 15 с, отмена клиента обрывает запрос. cwd не вынесен в схему: команда сама делает cd. Бюджет схем в registration.test поднят с 66 000 до 67 000 байт по решению владельца от 2026-12-15 (можно под новые инструменты): run_shell весит 974 байта после сокращения, всего 66 784.
Claude Code: живой вызов через claude -p не прошёл (истекла OAuth-сессия). По строкам бинарника 2.1.346: таймаут вызова MCP — жёсткий по часам (MCP_TOOL_TIMEOUT или per-server timeout), progress его не продлевает. Шлёт ли Claude Code progressToken, из бинарника не видно: если нет, run_shell в Claude Code ограничен 50 с.
Проверено: lint, typecheck, 198 тестов (test/shell.test.ts: видимость по host:execute и Where, формат, shell_disabled до POST и от WorldAPI, отказ без progress, progress на 10 и 20 с при поддельных таймерах), build; live-check против Moonlands (WorldAPI 4.9.0, токен viewer: 19 инструментов, run_shell нет); собранный сервер стартовал против заглушки WorldAPI с host:execute.

Решение владельца (2026-12-15): таймаут run_shell остаётся как есть — 50 с по умолчанию, больше только для клиентов с progressToken. Проверку Claude Code через MCP не делаем.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Добавлен run_shell (host:execute, destructive, untrusted): команда в папке сервера через POST /server/shell, ответ — строка «exit 0, 1.2 s, /bin/sh» с пометкой о таймауте или обрезке и вывод как есть, в ограде game-data. Перед командой GET /server/shell: выключенный shell.enabled объясняется до запуска. timeoutSeconds по умолчанию 50; до 600 — только когда клиент прислал progressToken, тогда progress раз в 10 с. Не регистрируется в одиночной игре. tool.ts передаёт инструментам extra.progress. Обновлены вики (Tools, Tokens-and-permissions, Security), CHANGELOG 5.2.0, CLAUDE.md. Риск: Claude Code проверен только по бинарнику — его таймаут не продлевается progress, а шлёт ли он progressToken, не подтверждено; README-счёт (50 → 52) остаётся задаче TASK-1.9.
<!-- SECTION:FINAL_SUMMARY:END -->
