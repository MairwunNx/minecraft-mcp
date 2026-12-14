---
id: TASK-2
title: 'Логи: протокольные сообщения MCP, сводка при старте и отладка запросов'
status: To Do
assignee: []
created_date: '2026-12-14T21:50:03Z'
labels:
  - logs
milestone: m-1
dependencies: []
priority: medium
type: feature
ordinal: 2900
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Владелец хочет, чтобы логи minecraft-mcp были красивыми и полезными, как и логи WorldAPI (WorldAPI TASK-2 и TASK-3, milestone 4.10.0). Сейчас сервер пишет четыре строки `[minecraft-mcp] …` в stderr (`src/index.ts`): при старте и при ошибке. Клиенты MCP складывают stderr в файл, поэтому человек видит эти строки редко, а ANSI-цвет там превратился бы в мусор.

Решения владельца (2026-12-14):
- **Протокольные логи MCP** (capability `logging`, `notifications/message`, `logging/setLevel`): клиент сам показывает их и выбирает уровень. stderr остаётся для старта и падений, с цветом только когда stderr — терминал.
- **Сводка при старте:** версия, адрес WorldAPI и его `worldApiVersion`, права токена, число инструментов, транспорт (stdio или Streamable HTTP).
- **`MINECRAFT_MCP_LOG=debug`** включает трассировку запросов к WorldAPI: метод, путь, статус, время.

Токен никогда не попадает ни в stderr, ни в протокольные логи.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Сервер объявляет capability logging, шлёт notifications/message и слушает logging/setLevel; проверено в Claude Code
- [ ] #2 При старте stderr показывает сводку: версия, адрес WorldAPI и worldApiVersion, права токена, число инструментов, транспорт
- [ ] #3 ANSI-цвет в stderr только когда он терминал; в файле клиента строки без escape-последовательностей
- [ ] #4 MINECRAFT_MCP_LOG=debug трассирует запросы к WorldAPI (метод, путь, статус, время), без токена в строках
- [ ] #5 Тесты, вики и CHANGELOG.md обновлены
<!-- AC:END -->
