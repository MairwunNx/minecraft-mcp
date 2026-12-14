---
id: TASK-1.8
title: Гайд по администрированию и цена контекста
status: Done
assignee:
  - '@claude'
created_date: '2026-12-14T16:42:37Z'
updated_date: '2026-12-14T23:52:40Z'
labels:
  - context
milestone: m-0
dependencies:
  - TASK-1.2
  - TASK-1.3
  - TASK-1.4
  - TASK-1.5
  - TASK-1.6
  - TASK-1.7
parent_task_id: TASK-1
priority: medium
type: docs
ordinal: 1800
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Агент должен проходить сценарий целиком, не изобретая порядок каждый раз. Схемы при этом не должны заметно вырасти.

## Что сделать

- **Гайд в `src/guides.ts`** «change something on the server»: найти (`list_files` с `grep`) → прочитать место → `edit_file` с `dryRun` → показать diff и спросить → записать → `Apply` (команда или `restart_server` с `wait`) → проверить `startup`. Второй сценарий — установка плагина: найти на Modrinth → спросить → `manage_files` upload по url → перезапуск. Описания инструментов ссылаются на гайд одной фразой.
- **Если есть подходящий MCP prompt** (`src/prompts.ts`) — добавить сценарий и туда.
- **Замер `tools/list`** до эпика (на коммите до TASK-1.1) и после: токены всех схем с полными правами и с `viewer`, через ctxray владельца или токенайзер. Цифры — в notes. Если прирост больше 15%, сократить описания.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Гайд описывает правку настройки и установку плагина, описания инструментов ссылаются на него
- [x] #2 Замер tools/list до и после записан в notes, прирост не больше 15% или объяснён
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Замерить tools/list до эпика (d61cf31) и сейчас: схемы с полными правами на Paper и с viewer, токены счётчиком ctxray (o200k с поправкой для Claude).
2. src/guides.ts: шаги «изменить настройку» и «поставить или обновить плагин» (Modrinth API, зависимости, старая версия jar, host:execute), из них — ADMIN_GUIDE.
3. Выдача гайда: list_files с guide (наш текст, без ограды game-data: Ours в tool.ts), ресурс worldapi://guide/administration для files:write, промпты change_setting и install_plugin из тех же шагов.
4. Описания edit_file и manage_files ссылаются на гайд одной фразой.
5. Тесты: гайд без ограды, ресурс по правам, промпты называют только существующие инструменты.
6. Повторный замер, вики (Tools, Example-prompts), CHANGELOG 5.2.0.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Замер tools/list (Paper, dedicated, схемы как их отдаёт listTools, JSON; токены — счётчик ctxray для Claude: o200k с поправкой claude-sonnet-5-5, local:o200k_base+calibrated). До эпика — d61cf31, код собран в отдельной папке с теми же node_modules.
- Полные права: 50 инструментов, 62 437 байт, 25 046 токенов → 52 инструмента, 67 395 байт, 27 023 токена: +7,9 %. До этой задачи было 26 937 (+7,6 %), гайд добавил 86 токенов.
- viewer: 19 инструментов, 21 868 байт, 8 759 токенов → 19, 21 910 байт, 8 777 токенов: +0,2 % (get_server_status с startup).
- Рост по инструментам, токены: list_files 319→539, read_file 573→885, edit_file 658→819, restart_server 386→489, get_server_status 402→420, новые manage_files 774 и run_shell 391.
- Сам гайд — 2 647 символов, 1 117 токенов: агент платит их, только когда просит list_files с guide или читает ресурс.
Прирост меньше 15 %, описания не сокращал.

Выдача гайда: list_files с guide возвращает его своим текстом, без ограды game-data (класс Ours в tool.ts: результат, который сервер написал сам). Ресурс worldapi://guide/administration — для files:write. Промпты change_setting и install_plugin собраны из тех же шагов SETTING_STEPS и PLUGIN_STEPS. Пример запросов Modrinth проверен на api.modrinth.com: search с facets categories, project/<slug>/version с loaders и game_versions, у файлов только sha1 и sha512 — поэтому sha256 в upload не передаётся.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Агент получил один путь для двух задач администрирования. Гайд в src/guides.ts описывает два сценария. Первый — правка настройки: найти через list_files (configs, grep), прочитать, edit_file с dryRun, diff и вопрос, запись, Apply командой или restart_server с wait, проверка отчёта о загрузке. Второй — установка или обновление плагина с Modrinth: версия и платформа, поиск через API, вопрос, upload с зависимостями, удаление старого jar, перезапуск и проверка. list_files с guide отдаёт гайд без ограды game-data, ресурс worldapi://guide/administration — токену с files:write. Промпты change_setting и install_plugin собраны из тех же шагов. Описания edit_file и manage_files ссылаются на гайд одной фразой.
Замер tools/list: с полными правами 25 046 → 27 023 токена (+7,9 % за эпик), у viewer 8 759 → 8 777 (+0,2 %). Цифры — в notes.
Проверка: lint, typecheck, 210 тестов (гайд без ограды и без вызова WorldAPI, ресурс по правам, промпты называют только существующие инструменты), build. Вики (Tools) и CHANGELOG 5.2.0 обновлены. Пример запросов в Example-prompts остаётся за TASK-1.9.
<!-- SECTION:FINAL_SUMMARY:END -->
