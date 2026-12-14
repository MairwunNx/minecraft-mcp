---
id: TASK-1.7
title: restart_server ждёт возвращения сервера, get_server_status показывает загрузку
status: Done
assignee:
  - '@claude'
created_date: '2026-12-14T16:42:37Z'
updated_date: '2026-12-14T23:36:48Z'
labels:
  - server
milestone: m-0
dependencies:
  - TASK-1.1
parent_task_id: TASK-1
priority: high
type: feature
ordinal: 1700
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Агент должен уметь ждать перезапуска. WorldAPI (TASK-1.12) в каждом процессе называет свой `bootId` и `phase`, а ждёт minecraft-mcp. Откат после неудачного старта не нужен.

## Что сделать

- **Поле `wait`** (секунды, до 50) у `restart_server`: после `restart` инструмент запоминает `bootId` и опрашивает `/server` раз в 2 с. Ошибка `unreachable` — нормальная стадия. Другой `bootId` с `phase: running` — готово, и тогда инструмент возвращает коротко `/server/startup`: время загрузки, что не включилось, ошибки по плагинам.
- **Не успел за `wait`:** ответ со стадией (stopping, down, starting) и советом вызвать `restart_server` с `action: "wait"`. Это новое действие: только ждать, ничего не планируя. Старый `bootId` хранится в памяти процесса. Отсчёт по умолчанию 60 с плюс загрузка — дольше 50 с, так что несколько вызовов `wait` — это нормально.
- **Progress-уведомления** во время ожидания.
- **`get_server_status`:** `include: ["startup"]`.
- **Описание:** WebSocket и `wait_for_event` рвутся при перезапуске, поэтому ждать через `wait`.
- **Тесты на моках** с последовательностью ответов: stopping → unreachable → starting → running.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 restart_server с wait дожидается нового bootId с phase running и возвращает отчёт о загрузке
- [x] #2 Не дождавшись, отвечает стадией и предлагает action wait, который продолжает ожидание
- [x] #3 get_server_status с include startup показывает отчёт
- [x] #4 Тесты, вики (Tools) и CHANGELOG.md обновлены
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. src/tools/restart.ts: ожидание перезапуска. Запомнить bootId из ответа restart/stop (в памяти процесса, по адресу WorldAPI), опрашивать GET /server раз в 2 с с коротким тайм-аутом на запрос; unreachable и timeout — стадия «down». Готово — другой bootId с phase running, тогда GET /server/startup и короткий текстовый отчёт.
2. restart_server: поле wait (0–50 с) для restart и stop, новое action "wait" (по умолчанию 50 с) без планирования; без server:read ждать нельзя — ошибка до отправки. Не дождавшись — стадия (countdown, stopping, down, starting) и совет вызвать action "wait". cancel забывает bootId. Progress на каждом опросе, отмена через signal. Инструмент становится untrusted: отчёт несёт строки лога. Описание: WebSocket и wait_for_event рвутся при перезапуске.
3. get_server_status: include "startup".
4. Тесты на моках: running(старый) → unreachable → running(новый); stopping → unreachable → starting → running; тайм-аут и action wait; include startup.
5. Вики Tools, CHANGELOG.md 5.2.0; lint, typecheck, test, build.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Факт из проверки WorldAPI 4.9.0 на Paper в Docker (TASK-1.16 в minecraft-worldapi, 14.12.2026): GET /server почти никогда не отвечает phase: stopping. В конце отсчёта WorldAPI вызывает stopping() и shutdown() в одном вызове на потоке сервера, а HTTP-сервер закрывается при выключении плагинов сразу после этого. При опросе раз в 200 мс было видно только running → нет ответа → running с новым bootId; starting тоже проскакивает почти мгновенно. Поэтому:
- конец ожидания — только другой bootId с phase: running; стадии stopping и starting необязательны;
- «нет ответа» сразу после restart — обычный путь, а не ошибка;
- тесты на моках проверяют и последовательность без stopping и starting: running (старый bootId) → unreachable → running (новый);
- phase: stopping приходит событием server.status по WebSocket, но сокет закрывается вместе с сервером.
Так же описано на странице вики WorldAPI API-Server.

- Ожидание в src/tools/restart.ts: bootId из ответа restart/stop хранится в памяти процесса по адресу WorldAPI; cancel и успешное ожидание его забывают. GET /server раз в 2 с, каждый запрос не дольше 5 с; unreachable, timeout и no_world — стадия down. Готово только при другом bootId с phase running, stopping и starting необязательны.
- restart_server стал untrusted: отчёт о загрузке несёт строки лога. Без server:read wait отказывает до планирования.
- Схемы уложились в бюджет 67 000 байт за счёт сокращения описаний restart_server и get_server_status, предел не поднимался.
- По просьбе владельца живую проверку в Claude Code и на сервере не делали, только тесты на моках.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
restart_server получил поле wait (до 50 с) и действие wait: ждёт нового bootId с phase running и отвечает коротким отчётом GET /server/startup (время загрузки, невключившиеся плагины, ошибки и предупреждения по источникам). Не дождавшись, называет стадию (countdown, stopping, down, starting) и советует action "wait"; во время ожидания шлёт progress. get_server_status принимает include startup. Тесты test/restart.test.ts на моках: running → нет ответа → running с новым bootId, stopping → нет ответа → starting → running, тайм-аут с продолжением, отмена, нехватка server:read, настоящая ошибка, include startup. lint, typecheck, test, build зелёные. Вики Tools и Example-prompts, CHANGELOG 5.2.0 обновлены. Живой проверки не было по решению владельца.
<!-- SECTION:FINAL_SUMMARY:END -->
