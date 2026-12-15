# minecraft-mcp

![minecraft-mcp: пусть ИИ-агент управляет вашим сервером](https://raw.githubusercontent.com/MairwunNx/minecraft-mcp/master/media/hero.webp)

[![npm](https://img.shields.io/npm/v/@mairwunnx/minecraft-mcp?logo=npm&label=npm&color=CB3837)](https://www.npmjs.com/package/@mairwunnx/minecraft-mcp) [![Release](https://img.shields.io/github/v/release/MairwunNx/minecraft-mcp?label=release)](https://github.com/MairwunNx/minecraft-mcp/releases/latest)

minecraft-mcp — MCP-сервер, с помощью которого ИИ-агент читает Minecraft-сервер и управляет им. Спросите его «кто онлайн и где они?», и он ответит по живым данным вашего мира.

Он работает рядом с вашим ИИ-клиентом, например Claude Desktop, Claude Code, Cursor или VS Code. Он обращается к [WorldAPI](https://github.com/MairwunNx/minecraft-worldapi) на сервере Paper, Fabric или NeoForge либо в мире, в котором вы играете один. Токен, который вы ему дадите, решает, что агенту можно.

[English version](https://github.com/MairwunNx/minecraft-mcp/blob/master/README.md)

## Что он умеет

- **52 инструмента** работают с сервером, мирами, блоками, сундуками, сущностями, игроками, командами, рейтингами, рецептами, файлами сервера, логами, оболочкой, Java-скриптами и данными с действиями других плагинов. Большинство инструментов принимает сразу несколько целей, поэтому агент делает меньше вызовов.
- **Инвентари**: чары, прочность и эффекты зелий каждого предмета, а также содержимое шалкеров и мешков.
- **Конфиги и логи**: агент находит настройку в любом месте папки сервера, показывает diff, меняет значение после вашего подтверждения и сохраняет комментарии. Он также говорит, нужны ли перезагрузка или перезапуск.
- **Плагины с Modrinth**: команда «поставь Chunky» — агент находит версию для вашего сервера, загружает её после вашего подтверждения, перезапускает сервер и проверяет, что плагин загрузился.
- **Файлы и оболочка**: агент перемещает, копирует и удаляет файлы, а также скачивает мир или папку плагина на ваш диск. С токеном владельца он выполняет команды оболочки в папке сервера.
- **Права из токена**: токен `viewer` открывает 19 инструментов, которые только читают. Режим «только чтение» прячет все инструменты, которые что-то меняют. Новые права токена агент видит без перезапуска.
- **Одиночная игра**: с модом WorldAPI в игре minecraft-mcp сам находит открытый мир и переходит за вами из мира в мир.
- **Ваш ник**: укажите его один раз, и вопрос «где я?» будет относиться к вам.
- **Живые события**: «скажи, когда Стив зайдёт».
- **Вебхуки**: «присылай смерти в мой Discord» настраивает вебхук через WorldAPI. Telegram, Slack, Teams и Google Chat работают так же.
- **Отмена**: агент смотрит на постройку, прежде чем её менять, и убирает поставленное, когда вы попросите.
- **Ошибки настройки**: если не хватает адреса, токена или самого WorldAPI, агент скажет, что не так, и как это исправить.
- **Безопасный вывод**: текст из игры, например чат и таблички, попадает к агенту как данные. Инструменты, которые что-то разрушают, предупреждают об этом, а токен не попадает в вывод.
- **Клиенты**: Claude Desktop в один клик или любой MCP-клиент через stdio или HTTP.

## Примеры

<p align="center"><img src="https://raw.githubusercontent.com/MairwunNx/minecraft-mcp/master/media/screenshots/ru/online.gif" width="760" alt="Claude Code поверх окна Minecraft: на вопрос, кто онлайн и не лагает ли сервер, он дважды вызывает minecraft-mcp и отвечает с TPS и временем тика">
  <br><sub>Кто онлайн и не лагает ли сервер — по цифрам самого сервера</sub></p>

<p align="center"><img src="https://raw.githubusercontent.com/MairwunNx/minecraft-mcp/master/media/screenshots/ru/lena.gif" width="760" alt="Вопрос, где Lena и чем она занята: её координаты и причина AFK из Mo’Afks">
  <br><sub>Где игрок и чем он занят, вместе с причиной AFK</sub></p>

<p align="center"><img src="https://raw.githubusercontent.com/MairwunNx/minecraft-mcp/master/media/screenshots/ru/bread.gif" width="760" alt="Просьба раздать всем хлеб и поставить утро: одна команда и одно изменение мира">
  <br><sub>Команды и изменения мира одной фразой</sub></p>

<p align="center"><img src="https://raw.githubusercontent.com/MairwunNx/minecraft-mcp/master/media/screenshots/ru/boss.gif" width="760" alt="Просьба призвать рядом с Lena эпического зомби-босса: агент находит её и вызывает Mo’Bosses через WorldAPI">
  <br><sub>И действия других плагинов: босс Mo’Bosses рядом с игроком</sub></p>

## Как начать

1. Поставьте [WorldAPI](https://github.com/MairwunNx/minecraft-worldapi) 4.9.0 или новее на сервер Paper, Fabric или NeoForge и создайте токен командой `/worldapi token create agent`. Играете один? Положите мод WorldAPI в игру, и адрес с токеном не понадобятся: `claude mcp add minecraft -- npx -y @mairwunnx/minecraft-mcp`. Остальное — на странице [Singleplayer](https://github.com/MairwunNx/minecraft-mcp/wiki/Singleplayer) вики.
2. Добавьте minecraft-mcp в клиент. В Claude Desktop откройте [minecraft-mcp.mcpb](https://github.com/MairwunNx/minecraft-mcp/releases/latest/download/minecraft-mcp.mcpb). В Claude Code выполните:

   ```sh
   claude mcp add minecraft -e WORLDAPI_URL=http://localhost:8110/api/v1 -e WORLDAPI_TOKEN=your-token -- npx -y @mairwunnx/minecraft-mcp
   ```

3. Спросите «как дела у сервера?». Cursor, VS Code и HTTP описаны на странице [Installation](https://github.com/MairwunNx/minecraft-mcp/wiki/Installation) вики (на английском).

## Попробуйте вживую

Moonlands — мой хардкорный сервер с друзьями. Он работает на WorldAPI и открыт для чтения всем. Направьте агента туда без токена:

```sh
claude mcp add moonlands -e WORLDAPI_URL=https://minecraft.mairwunnx.com/worldapi/api/v1 -- npx -y @mairwunnx/minecraft-mcp
```

Потом спросите «кто больше всех играл на Moonlands на этой неделе?». Сам сервер — на [minecraft.mairwunnx.com](https://minecraft.mairwunnx.com). Для игроков из России есть адрес `ru.minecraft.mairwunnx.com`.

## Документация

Всё остальное — в [вики](https://github.com/MairwunNx/minecraft-mcp/wiki), на английском.

**Игрокам и владельцам серверов**

- [Installation](https://github.com/MairwunNx/minecraft-mcp/wiki/Installation), затем [Claude Desktop](https://github.com/MairwunNx/minecraft-mcp/wiki/Claude-Desktop), [Claude Code](https://github.com/MairwunNx/minecraft-mcp/wiki/Claude-Code), [Cursor](https://github.com/MairwunNx/minecraft-mcp/wiki/Cursor) или [Other clients](https://github.com/MairwunNx/minecraft-mcp/wiki/Other-clients)
- [Singleplayer](https://github.com/MairwunNx/minecraft-mcp/wiki/Singleplayer)
- [Configuration](https://github.com/MairwunNx/minecraft-mcp/wiki/Configuration)
- [Tokens and permissions](https://github.com/MairwunNx/minecraft-mcp/wiki/Tokens-and-permissions)
- [Tools](https://github.com/MairwunNx/minecraft-mcp/wiki/Tools)
- [Example prompts](https://github.com/MairwunNx/minecraft-mcp/wiki/Example-prompts)
- [Security](https://github.com/MairwunNx/minecraft-mcp/wiki/Security)
- [Troubleshooting](https://github.com/MairwunNx/minecraft-mcp/wiki/Troubleshooting)

**Разработчикам**

- [Building from source](https://github.com/MairwunNx/minecraft-mcp/wiki/Building-from-source)
- [Architecture](https://github.com/MairwunNx/minecraft-mcp/wiki/Architecture)
- [Development](https://github.com/MairwunNx/minecraft-mcp/wiki/Development)
- [Releasing](https://github.com/MairwunNx/minecraft-mcp/wiki/Releasing)

## Связанные проекты

- **[Moonlands](https://minecraft.mairwunnx.com)** — хардкорный сервер, на котором всё это работает.
- **[WorldAPI](https://github.com/MairwunNx/minecraft-worldapi)** — REST и WebSocket API к миру, игрокам и статистике сервера на Paper, Fabric или NeoForge.
- **[Allay](https://github.com/allay-ai/minecraft)** — ИИ-помощник в игре: спрашивайте командой `/ask` прямо в чате.
- **[Allay Server](https://github.com/allay-ai/server)** — бэкенд Allay.
- **[Mo’Joins](https://github.com/MairwunNx/mojoins)** — сообщения о входе и выходе на языке каждого игрока.
- **[Mo’Afks](https://github.com/MairwunNx/moafks)** — безопасный AFK-режим, который не мешает пропустить ночь.
- **[Mo’Bosses](https://github.com/MairwunNx/mobosses)** — монстры, которые появляются боссами с классами, способностями и добычей.
- **[minecraft-exporter](https://github.com/MairwunNx/minecraft-exporter)** — метрики Prometheus из WorldAPI.
- **[minecraft-grafana](https://github.com/MairwunNx/minecraft-grafana)** — дашборд Grafana для WorldAPI.

## Раскрытие контента

- **Код от ИИ.** Большую часть кода написали ИИ-агенты.
- **Для ИИ-клиентов.** Он работает внутри вашего ИИ-клиента и обращается только к тому WorldAPI, который вы указали. Сам он моделей не запускает.
- Телеметрии, платных функций и рекламы нет.

> Сделал Павел Ерохин (Pavel Erokhin), он же mairwunnx.
