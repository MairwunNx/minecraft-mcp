---
id: decision-1
title: Бюджет размера схем инструментов — до 70 000 байт
date: '2026-12-14T23:38:11Z'
status: proposed
---
## Context

<!-- SECTION:CONTEXT:BEGIN -->
Тест registration.test.ts ограничивает суммарный размер схем инструментов. Его поднимали под новые инструменты, в заметке задачи остался предел 66 000 байт, а в тесте стоял 67 000.
<!-- SECTION:CONTEXT:END -->

## Decision

<!-- SECTION:DECISION:BEGIN -->
Решение владельца (2026-12-15): предел — 70 000 байт, поднимать до него можно, когда нужно.
<!-- SECTION:DECISION:END -->

## Consequences

<!-- SECTION:CONSEQUENCES:BEGIN -->
Тест проверяет меньше 70 000 байт. Описания по-прежнему держим короткими: каждая схема стоит токенов каждой сессии.
<!-- SECTION:CONSEQUENCES:END -->

