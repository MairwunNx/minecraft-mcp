---
id: TASK-1.5
title: 'manage_files: переместить, скопировать, удалить, создать папку, загрузить'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-14T16:42:37Z'
updated_date: '2026-12-14T23:08:33Z'
labels:
  - files
milestone: m-0
dependencies:
  - TASK-1.3
parent_task_id: TASK-1
priority: high
type: feature
ordinal: 1500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Удалять, переименовывать, перемещать и загружать файлы — это новый инструмент. В `edit_file` эти поля раздули бы его схему и смешали бы правку содержимого с операциями над файлами. Нужны WorldAPI TASK-1.8 и TASK-1.10.

## Что сделать

- **`manage_files`** (`files:write`, `destructive`): `operations: [{op, path, to?, overwrite?, recursive?, from?, extract?}]`, где `op` — `move`, `copy`, `delete`, `mkdir` или `upload`.
- **upload:** `from: {url}` идёт в `/files/fetch` (например, jar с Modrinth). `from: {localPath}` — потоком с диска агента в `/files/upload`, по правилам путей из TASK-1.3. Текст сюда не входит: его пишет `edit_file` через `content`.
- **Порядок и остановка** на первой ошибке — через `inOrder` из `common.ts`. Подряд идущие move, copy, delete и mkdir уходят одним `/files/operations`, загрузки — отдельными вызовами на своём месте.
- **Ответ — текстом,** строка на операцию, плюс `Apply: …`, где он есть.
- **Описание:** перед удалением, заменой и установкой jar — подтверждение у человека. jar и другие программы требуют `host:execute`.
- **Счёт инструментов** растёт на один — учесть в README (TASK-1.9).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 manage_files выполняет move, copy, delete, mkdir и upload по порядку и останавливается на первой ошибке
- [x] #2 upload из localPath идёт потоком, upload из url — через /files/fetch
- [x] #3 Тесты на моках, вики (Tools) и CHANGELOG.md обновлены
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. client.ts: тело запроса продлевает 30-секундный таймаут тишины, как ответ; заголовок-ожидание (снимается до отправки) даёт /files/fetch и /files/upload 6 минут: WorldAPI качает до 5 минут и распаковывает до 1 ГиБ.
2. src/upload.ts: localPath по правилам saveTo (localTarget: по HTTP только внутри MCP_FILES_DIR, ссылки раскрыты), только обычный файл; sha256 считается заранее и идёт в WorldAPI, тело — поток с диска с Content-Length в PUT /files/upload.
3. manage_files в tools/files.ts (files:write, destructive, untrusted): operations до 50, op move/copy/delete/mkdir/upload. Все операции проверяются до первого вызова (лишние и недостающие поля, from ровно с url или localPath, файл на месте). Подряд идущие move/copy/delete/mkdir — один POST /files/operations, upload — PUT /files/upload или POST /files/fetch на своём месте. Семантика inOrder: первая упавшая операция — ошибка вызова, дальше ran/failed/notRun; частичный ответ /files/operations разворачивается по операциям.
4. Ответ текстом: строка на операцию с note WorldAPI, размером и sha256 загрузки, источником fetch, diff текстовой загрузки; Failed с подсказкой, Not run; Apply-строки без повторов.
5. Мок принимает бинарное тело; тесты: пакетирование и порядок, остановка, поток из файла и sha256, fetch, отказ без MCP_FILES_DIR по HTTP, проверка полей, таймаут тела; registration: 51 у owner.
6. Вики Tools (Files, 2 инструмента; счёт 51) и Tokens-and-permissions при необходимости, CHANGELOG.md 5.2.0, CLAUDE.md-таблица (upload.ts). README — в TASK-1.9.
7. lint, typecheck, test, build; live-check только чтение (запись на Moonlands — нет).
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Сделано: manage_files в src/tools/files.ts (files:write, destructive, untrusted), src/upload.ts (localPath по правилам saveTo, sha256 заранее, поток в PUT /files/upload с Content-Length; url — POST /files/fetch), localTarget называет поле в ошибках.
Решения: inOrder из common.ts напрямую не подошёл — пакет /files/operations сам отвечает ran/failed/notRun, поэтому цикл в инструменте разворачивает его по операциям с той же семантикой (первая упавшая операция — ошибка вызова, дальше ran/failed/notRun). Все операции и локальные файлы проверяются до первого вызова. dryRun, force и createFolders не вынесены в схему: папки делает mkdir в том же пакете, текст пишет edit_file. Бюджет схем в registration.test поднят с 64 000 до 66 000 байт: manage_files весит 1,9 КБ после сокращения.
Находка по ходу: таймаут 30 секунд тишины считал только ответ, и загрузка дольше 30 секунд обрывалась. Теперь его продлевает и отправка тела, а WAIT_HEADER даёт /files/upload и /files/fetch 6 минут (WorldAPI качает до 5 минут).
Проверено: lint, typecheck, 190 тестов (test/manage.test.ts), build; live-check только чтение против Moonlands (WorldAPI 4.9.0); собранный dist против живого Paper 26.3 с WorldAPI dev через paper_smoke.py: пакет mkdir/upload localPath 3 МБ/copy/move/upload zip с extract/delete, байты совпали; in_use на plugins останавливает остальное; первая ошибка — isError; fetch с GitHub (текст с diff); 127.0.0.1 — address_refused; без overwrite — file_exists. Запись на Moonlands не делалась. README (счёт 50 → 51) — в TASK-1.9.

Решение владельца (2026-12-15): бюджет размера схем можно поднимать под новые инструменты, предел 66 000 байт остаётся.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
manage_files выполняет до 50 шагов по порядку: move (и переименование), copy, delete, mkdir и upload. Подряд идущие операции над файлами уходят одним POST /files/operations, загрузки — на своём месте: по url WorldAPI скачивает сам (/files/fetch), localPath идёт потоком с диска агента в PUT /files/upload с sha256, который WorldAPI сверяет; по HTTP — только внутри MCP_FILES_DIR. Первая ошибка останавливает остальное: первая — ошибка вызова, дальше ответ называет, что выполнено, что упало и что не запускалось. Ответ — строка на шаг с заметкой WorldAPI, размером и sha256, diff текстовой загрузки и Apply-строки без повторов. Клиент больше не обрывает загрузку по таймауту, пока тело отправляется. Проверено тестами на моках и на живом Paper с WorldAPI dev. Вики (Tools, Configuration, Security, Architecture), CHANGELOG.md и CLAUDE.md обновлены, счёт в README — в TASK-1.9.
<!-- SECTION:FINAL_SUMMARY:END -->
