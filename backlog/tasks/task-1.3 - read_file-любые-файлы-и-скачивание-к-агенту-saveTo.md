---
id: TASK-1.3
title: 'read_file: любые файлы и скачивание к агенту (saveTo)'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-14T16:42:37Z'
updated_date: '2026-12-14T22:47:39Z'
labels:
  - files
milestone: m-0
dependencies:
  - TASK-1.1
parent_task_id: TASK-1
priority: high
type: feature
ordinal: 1300
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Владелец хочет, чтобы агент быстро забирал к себе файл или целую папку архивом. Через контекст это дорого, поэтому файл идёт прямо на диск рядом с агентом, а в ответ — только путь. Нужны WorldAPI TASK-1.1 и TASK-1.9.

## Что сделать

- **Бинарный файл:** вместо ошибки — короткий ответ «binary, 1.2 MB: read it with saveTo».
- **`saveTo`** — локальный путь. Один файл сохраняется как есть. Папка или `paths` (несколько путей) — zip из `/files/download`. С `extract: true` zip распаковывается в папку `saveTo`: библиотеку (`fflate` или `yauzl`) выбрать по размеру и поддержке потоков, с защитой от zip slip. Ответ: локальный путь, размер, sha256, число файлов, без содержимого.
- **Правила путей** — из эпика: stdio — любой путь, по HTTP — только внутри `MCP_FILES_DIR` (новая переменная в `src/config.ts`), без неё `saveTo` выключен с объяснением. Существующий файл не перезаписывается без `overwrite: true`.
- **Поток на диск** без чтения в память. 413 `too_large` WorldAPI — понятным текстом.
- **Эффект остаётся `read`:** сервер не меняется. Описание говорит, что `saveTo` пишет на диск агента.
- SNBT (WorldAPI TASK-1.13) приходит как обычный текст и отдельной работы не требует.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 read_file на бинарный файл отвечает коротко и предлагает saveTo
- [x] #2 saveTo сохраняет файл байт в байт и папку zip-архивом, extract распаковывает его без zip slip
- [x] #3 По HTTP без MCP_FILES_DIR saveTo выключен, с ней пути за её пределами отклоняются
- [x] #4 Тесты, вики (Tools, Configuration, Security) и CHANGELOG.md обновлены
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Config: MCP_FILES_DIR (filesDir) и флаг http из index.ts; HELP, server.json.
2. client.ts: срок 30 с считается от последнего полученного байта, а не на весь ответ, чтобы большой файл качался потоком, а зависший сервер по-прежнему обрывался.
3. src/download.ts: правила локальных путей (stdio — любой путь, относительный от cwd или MCP_FILES_DIR; HTTP — только внутри MCP_FILES_DIR, без неё saveTo выключен; realpath против ссылок), поток /files/download во временный файл с sha256 и переименование, без перезаписи без overwrite; zip — счёт файлов и распаковка через yauzl (zip64, проверка имён) с защитой от zip slip и ссылок в папке назначения.
4. read_file: binary_file → короткий ответ с размером и советом saveTo; поля saveTo, paths, pattern, extract, overwrite; ответ — путь, размер, sha256, число файлов. Эффект read, описание говорит, что saveTo пишет на диск агента.
5. Тесты: бинарный ответ, файл байт в байт, zip, extract, zip slip, правила путей, too_large, поток.
6. Вики (Tools, Configuration, Security), CHANGELOG.md 5.2.0, проверки, коммит, пуш.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Сделано: read_file получил saveTo, paths, pattern, extract, overwrite (src/download.ts). Один файл — поток из GET /files/download во временный файл рядом с целью, sha256 сверяется с X-SHA256, потом rename. Папка или несколько путей — zip, в ответе число файлов. extract качает zip во временную папку и распаковывает через yauzl. binary_file в read_file — короткий ответ с размером и советом saveTo, не ошибка. MCP_FILES_DIR в config.ts, флаг http из index.ts.
Решения: yauzl, а не fflate — читает центральный каталог, zip64 (Java пишет его для больших файлов), проверяет имена; fflate распаковывает поток по локальным заголовкам, а Java пишет data descriptor. Отсюда zip сначала ложится на диск, потом распаковывается. Zip slip: yauzl отклоняет абсолютные имена и .., place() проверяет ещё раз, не пишет через ссылки и создаёт файлы с wx. Относительный saveTo считается от MCP_FILES_DIR, если задана, иначе от cwd; ~ — домашняя папка. Папка или путь со слешем в конце — имя файла из Content-Disposition. extract в непустую папку и замена файла — только с overwrite. path «.» — вся папка сервера. Срок 30 с в client.ts теперь отсчитывается от последнего байта, а не на весь ответ: иначе файл больше пары сотен мегабайт не скачать.
Проверено: lint, typecheck, 170 тестов, build. test/download.test.ts: байт в байт, sha256-несовпадение, overwrite, имя из Content-Disposition, zip и счёт файлов, extract с mtime, четыре вида zip slip, ссылки в папке, HTTP без MCP_FILES_DIR, пути за её пределами и через ссылку, 413, срок по тишине. Вживую на собранном dist: zip от Java (jar, deflate, data descriptor, кириллица) распакован, diff -r совпал; файл 763 МБ сохранён потоком, sha256 совпал, пик RSS 118 МБ. На Moonlands не проверено: токен из cloud.env — viewer, без files:read.
Попутно отдельным коммитом: npm audit fix (cross-spawn).
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
read_file скачивает к агенту: saveTo сохраняет файл как есть (sha256 сверен с WorldAPI), папку или несколько paths — zip, extract распаковывает его без zip slip и записи через ссылки. В ответе только путь, размер, число файлов и sha256. Бинарный файл при чтении отвечает одной строкой с размером и советом saveTo. По HTTP saveTo работает только внутри новой MCP_FILES_DIR и выключен без неё, в stdio она ограничивает, если задана. Чтобы большие файлы доходили, срок ответа WorldAPI теперь 30 с тишины, а не 30 с всего. Эффект read_file по-прежнему read. Проверено тестами, сборкой, распаковкой zip от Java и потоком 763 МБ. Вики (Tools, Configuration, Security, Architecture), CHANGELOG.md, server.json обновлены. Не проверено на Moonlands: нужен токен с files:read.
<!-- SECTION:FINAL_SUMMARY:END -->
