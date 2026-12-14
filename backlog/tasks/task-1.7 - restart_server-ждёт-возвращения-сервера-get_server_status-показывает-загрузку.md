---
id: TASK-1.7
title: restart_server ждёт возвращения сервера, get_server_status показывает загрузку
status: To Do
assignee: []
created_date: '2026-12-14T16:42:37Z'
updated_date: '2026-12-14T22:17:25Z'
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
- [ ] #1 restart_server с wait дожидается нового bootId с phase running и возвращает отчёт о загрузке
- [ ] #2 Не дождавшись, отвечает стадией и предлагает action wait, который продолжает ожидание
- [ ] #3 get_server_status с include startup показывает отчёт
- [ ] #4 Тесты, вики (Tools) и CHANGELOG.md обновлены
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Факт из проверки WorldAPI 4.9.0 на Paper в Docker (TASK-1.16 в minecraft-worldapi, 14.12.2026): GET /server почти никогда не отвечает phase: stopping. В конце отсчёта WorldAPI вызывает stopping() и shutdown() в одном вызове на потоке сервера, а HTTP-сервер закрывается при выключении плагинов сразу после этого. При опросе раз в 200 мс было видно только running → нет ответа → running с новым bootId; starting тоже проскакивает почти мгновенно. Поэтому:
- конец ожидания — только другой bootId с phase: running; стадии stopping и starting необязательны;
- «нет ответа» сразу после restart — обычный путь, а не ошибка;
- тесты на моках проверяют и последовательность без stopping и starting: running (старый bootId) → unreachable → running (новый);
- phase: stopping приходит событием server.status по WebSocket, но сокет закрывается вместе с сервером.
Так же описано на странице вики WorldAPI API-Server.
<!-- SECTION:NOTES:END -->
