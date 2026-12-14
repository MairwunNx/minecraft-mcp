---
id: TASK-3.2
title: Замер производительности до миграции
status: To Do
assignee: []
created_date: '2026-12-14T22:28:25Z'
labels:
  - faa
milestone: m-2
dependencies:
  - TASK-3.1
parent_task_id: TASK-3
priority: medium
type: spike
ordinal: 3150
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Владелец надеется, что миграция что-нибудь даст по производительности. Чтобы это проверить, нужна базовая линия на коде до переезда, иначе сравнивать будет не с чем. Важное для MCP-сервера: время старта до первого `tools/list`, размер ответа `tools/list` (каждая сессия платит за схемы контекстом), память процесса, задержка вызова инструмента поверх WorldAPI, размер пакета npm и `.mcpb`.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Скрипт замера лежит в scripts/ и повторяем: старт до tools/list, размер tools/list для viewer и owner, память, задержка вызова на моке WorldAPI, размер пакета
- [ ] #2 Базовые цифры на коде до миграции записаны в notes эпика
- [ ] #3 Список мест, где можно выиграть, с оценкой, записан в notes эпика
<!-- AC:END -->
