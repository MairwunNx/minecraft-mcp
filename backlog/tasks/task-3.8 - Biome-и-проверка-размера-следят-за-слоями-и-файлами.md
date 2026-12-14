---
id: TASK-3.8
title: Biome и проверка размера следят за слоями и файлами
status: To Do
assignee: []
created_date: '2026-12-14T22:28:26Z'
updated_date: '2026-12-14T22:30:14Z'
labels:
  - faa
milestone: m-2
dependencies:
  - TASK-3.5
  - TASK-3.6
  - TASK-3.7
parent_task_id: TASK-3
priority: medium
type: chore
ordinal: 3700
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Правила FAA в TypeScript — соглашение: `index.ts` ничего не прячет от прямого импорта (вики FAA, Structure). Владелец хочет, чтобы порядок держали инструменты, а не память агента.

Решение владельца (14.12.2026): как в ctxray и coinbeat (`~/c/personal/ctxray`, `~/c/personal/coinbeat`).
- **Размер файлов:** около 120 строк, не больше 200. Каталоги i18n и фикстуры не считаются. Biome такого правила не имеет, поэтому там это `scripts/check-file-size.ts` (и `scripts/lib/file-size.ts`), который валит CI. Здесь Node, а не Bun: скрипт переносится под Node.
- **Biome** как в их `biome.json`: `lineWidth` 120, `noRestrictedImports` запрещает `../../**` с подсказкой импортировать другой слой через алиас, алиасы `#features/*`, `#entities/*`, `#shared/*` в `imports` package.json, `organizeImports`. Сгенерированный клиент (`src/generated`) не проверяется ни Biome, ни проверкой размера.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 npm run lint падает на импорте другого слоя мимо алиаса (../../**), алиасы #features, #entities и #shared работают в typecheck, тестах и сборке
- [ ] #2 Проверка размера (около 120 строк, не больше 200, без src/generated, i18n и фикстур) входит в npm run lint или отдельный скрипт, и CI падает на файле длиннее 200 строк
- [ ] #3 Нарушения на текущем коде исправлены или помечены FAA exception
- [ ] #4 CLAUDE.md называет правило маленьких файлов и команду проверки, как в ctxray
<!-- AC:END -->
