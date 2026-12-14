---
id: TASK-1.2
title: 'list_files: дерево без простыни и поиск по имени и содержимому'
status: To Do
assignee: []
created_date: '2026-12-14T16:42:37Z'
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
- [ ] #1 list_files с depth показывает дерево текстом, большие папки свёрнуты в строку-сводку
- [ ] #2 list_files с grep или pattern ищет по всему дереву и отвечает строками путь:строка
- [ ] #3 Замер токенов до и после записан в notes, текст хотя бы втрое короче JSON
- [ ] #4 Тесты на форматирование и выбор эндпоинта, вики (Tools) и CHANGELOG.md обновлены
<!-- AC:END -->
