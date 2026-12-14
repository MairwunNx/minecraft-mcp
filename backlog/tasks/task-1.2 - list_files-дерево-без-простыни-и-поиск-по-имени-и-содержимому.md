---
id: TASK-1.2
title: 'list_files: дерево без простыни и поиск по имени и содержимому'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-14T16:42:37Z'
updated_date: '2026-12-14T22:39:12Z'
labels:
  - files
  - context
milestone: m-0
dependencies:
  - TASK-1.1
parent_task_id: TASK-1
priority: high
type: feature
ordinal: 1200
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Агент должен сам найти файл («поменяй радиус спавна» → `server.properties`) и видеть нужную папку целиком без простыни. Нужны WorldAPI TASK-1.2 (дерево) и TASK-1.3 (поиск). Новый инструмент не нужен: это поля `list_files`.

## Что сделать

- **Поля:** `depth`, `pattern`, `grep`, `regex`, `cursor`. `configs` остаётся. С `grep` или `pattern`, где есть `**`, инструмент идёт в `/files/search`, иначе — в `/files`.
- **Вывод — текстом,** одна строка на запись: `plugins/LuckPerms/config.yml  12 KB  2026-12-01  rw`. У папок — `/` в конце, вложенность — отступом. Свёрнутая папка — `world/region/  1 204 files, 2.1 GB, .mca`. Внизу — `nextCursor …`. Размеры человеческие, даты короткие, права одной меткой.
- **Поиск — как `rg -n`:** `путь:строка<tab>текст`, между файлами `--`, внизу — сколько просмотрено и почему ответ частичный.
- **Замер:** листинг `plugins/` Moonlands в нынешнем JSON и в новом тексте. Токены до и после — в notes, цель — хотя бы втрое меньше.
- **Описание короче нынешнего,** подробности — в гайде (TASK-1.8).
- `untrusted` остаётся: имена файлов тоже данные.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 list_files с depth показывает дерево текстом, большие папки свёрнуты в строку-сводку
- [x] #2 list_files с grep или pattern ищет по всему дереву и отвечает строками путь:строка
- [x] #3 Замер токенов до и после записан в notes, текст хотя бы втрое короче JSON
- [x] #4 Тесты на форматирование и выбор эндпоинта, вики (Tools) и CHANGELOG.md обновлены
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Замер «до»: list_files plugins/ на Moonlands в нынешнем JSON (read-only токен).
2. list_files: поля depth, pattern, grep, regex, cursor. С grep или ** в pattern — GET /files/search (name = pattern), иначе GET /files (depth, pattern, cursor). Pattern с «/» без depth открывает столько уровней, сколько в нём частей. cursor с поиском — ошибка: у поиска нет страниц.
3. Форматтеры: formatListing (строка на запись, отступ по depth, «/» у папок, размер, дата, rw/r, свёрнутая папка — сводкой, nextCursor внизу) и formatSearch (как rg -n: path:line<tab>text, -- между файлами; без grep — пути с размером и датой; внизу просмотрено, пропущено и почему ответ частичный, своими словами, без limit, которого у инструмента нет).
4. Описание короче нынешнего, untrusted остаётся.
5. Тесты: форматирование, выбор эндпоинта, cursor с поиском.
6. Замер «после» тем же листингом, в notes. Вики Tools, CHANGELOG 5.2.0.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Сделано: поля depth, pattern, grep, regex, cursor. С grep или ** в pattern — /files/search (pattern уходит в name), иначе /files. Pattern с «/» без depth открывает столько уровней, сколько в нём частей (plugins/*/config.yml → depth 3), иначе /files с depth 1 ничего не найдёт. cursor с поиском — ошибка: у /files/search нет страниц. Подсказку WorldAPI для truncated=limit («Raise limit up to 1000») не показываю: у инструмента нет limit, итоговая строка пишется своими словами.
Описание: 376 символов против 413 у прежнего.
Замер, предварительно: токен Moonlands из cloud.env без files:read (missing_scope), чтение plugins/ по ssh автоматический режим не пропустил. Поэтому мерил на локальном снимке ~/c/personal/minecraft/data/minecraft/plugins: JSON в той форме, что отдаёт WorldAPI (ApiJson, explicitNulls=false, modified с наносекундами), против formatListing. depth 1: 13 записей, 2251 символ JSON против 449 текста (5,0×). depth 2: 38 записей, 6418 против 1481 (4,3×). Это символы, не токены: локального токенизатора нет. JSON со скобками, кавычками и ISO-датами обычно дороже текста в токенах на символ, так что разница в токенах, скорее всего, не меньше. Замер на Moonlands в токенах ждёт доступа.

Замер на Moonlands (plugins/ с сервера по ssh, только чтение; JSON собран в форме ответа WorldAPI): depth 1 — 31 запись, 5353 символа JSON против 1114 текста (4,8×); depth 2 — 122 записи, 20 840 против 5182 (4,0×). В токенах не посчитано: локального токенизатора нет, установку @anthropic-ai/tokenizer автоматический режим не пропустил.

Токены (@anthropic-ai/tokenizer, тот же список Moonlands): depth 1 — 1898 токенов JSON против 510 текста (3,7×); depth 2 — 7056 против 2107 (3,35×). Цель «хотя бы втрое» выполнена.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
list_files получил поля depth, pattern, grep, regex и cursor и отвечает текстом вместо JSON. С grep или ** в pattern он идёт в /files/search и печатает строки как rg -n (path:line<tab>text, -- между файлами, внизу — сколько просмотрено и почему ответ частичный). Иначе идёт в /files: строка на запись с размером, датой и rw/r, отступ по depth, большая папка — одной строкой-сводкой, внизу nextCursor. Pattern с «/» без depth сам открывает нужное число уровней, cursor с поиском даёт ошибку. Описание стало короче (376 символов против 413), untrusted остался.
Проверка: lint, typecheck, 152 теста (форматирование, выбор эндпоинта, cursor с поиском), build. Замер на plugins/ Moonlands: в 3,35–3,7 раза меньше токенов, чем JSON.
Обновлены вики (Tools) и CHANGELOG.md (5.2.0). Подробности для агента — в гайде TASK-1.8.
<!-- SECTION:FINAL_SUMMARY:END -->
