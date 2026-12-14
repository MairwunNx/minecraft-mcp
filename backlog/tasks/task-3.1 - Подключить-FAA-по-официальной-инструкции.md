---
id: TASK-3.1
title: Подключить FAA по официальной инструкции
status: To Do
assignee: []
created_date: '2026-12-14T22:28:25Z'
labels:
  - faa
milestone: m-2
dependencies:
  - TASK-1.9
  - TASK-2
parent_task_id: TASK-3
priority: medium
type: chore
ordinal: 3100
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Владелец хочет подключить FAA так, как велит её документация: `SETUP.md` в репозитории FAA отправляет агента в навык `faa-setup`, а без агента — `claude plugin install faa --marketplace MairwunNx/Feature-Action-Architecture` (с `--scope project`, чтобы плагин попал в `.claude/settings.json` и приехал через git) или `npx skills add` в `.agents/skills/`. В проекте `.agents/skills` — ссылка на `.claude/skills`, где лежат и локальные навыки, исключённые из git (`.git/info/exclude`): установка не должна их задеть. Каждое изменение файла проекта показать владельцу до записи, как требует навык.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Плагин faa подключён на уровне проекта по SETUP.md и навыку faa-setup, навыки faa, faa-new, faa-migrate и faa-review доступны в Claude Code
- [ ] #2 CLAUDE.md содержит строку о FAA, которую добавляет faa-setup
- [ ] #3 Локальные навыки в .claude/skills не попали в git и не сломались, npm run lint зелёный
<!-- AC:END -->
