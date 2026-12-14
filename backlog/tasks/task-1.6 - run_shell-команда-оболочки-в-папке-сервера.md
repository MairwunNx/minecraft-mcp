---
id: TASK-1.6
title: 'run_shell: команда оболочки в папке сервера'
status: To Do
assignee: []
created_date: '2026-12-14T16:42:37Z'
updated_date: '2026-12-14T21:45:20Z'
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
- [ ] #1 run_shell виден только с host:execute и не в одиночной игре
- [ ] #2 Команда возвращает код выхода, время и вывод, shell_disabled объясняет, как включить
- [ ] #3 Тесты, вики (Tools, Tokens-and-permissions, Security) и CHANGELOG.md обновлены
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
WorldAPI 4.9.0 добавила GET /server/shell (host:execute): enabled, shell, defaultTimeoutSeconds, maxTimeoutSeconds, maxRunning. В этой задаче: npm run generate, чтобы клиент знал эндпоинт, и читать enabled — тогда run_shell объясняет выключенный shell.enabled до команды, а не после 403 shell_disabled. Решение владельца 2026-12-14: перегенерация идёт в рамках задач этого эпика.
<!-- SECTION:NOTES:END -->
