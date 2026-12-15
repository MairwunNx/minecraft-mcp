# minecraft-mcp

![minecraft-mcp: let an AI agent run your server](https://raw.githubusercontent.com/MairwunNx/minecraft-mcp/master/media/hero.webp)

[![npm](https://img.shields.io/npm/v/@mairwunnx/minecraft-mcp?logo=npm&label=npm&color=CB3837)](https://www.npmjs.com/package/@mairwunnx/minecraft-mcp) [![Release](https://img.shields.io/github/v/release/MairwunNx/minecraft-mcp?label=release)](https://github.com/MairwunNx/minecraft-mcp/releases/latest)

minecraft-mcp is an MCP server that lets an AI agent read and run a Minecraft server. Ask it “who’s online and where are they?”, and it answers from your world’s live data.

It sits next to your AI client, such as Claude Desktop, Claude Code, Cursor, or VS Code. It talks to [WorldAPI](https://github.com/MairwunNx/minecraft-worldapi) on a Paper, Fabric, or NeoForge server, or in the world you play alone. The token you give it decides what the agent may do.

[Русская версия](https://github.com/MairwunNx/minecraft-mcp/blob/master/README.RU.md)

## What it does

- **52 tools** cover the server, worlds, blocks, chests, entities, players, commands, leaderboards, recipes, server files, logs, the shell, Java scripts, and the data and actions of other plugins. Most tools take several targets per call, so the agent makes fewer calls.
- **Inventories**: enchantments, durability, and potion effects of each item, plus the contents of shulker boxes and bundles.
- **Configs and logs**: the agent finds a setting anywhere in the server folder, shows the diff, changes the value after you confirm, and keeps the comments. It also says whether the change needs a reload or a restart.
- **Plugins from Modrinth**: “install Chunky” finds the version for your server, uploads it after you confirm, restarts the server, and checks that it loaded.
- **Files and the shell**: the agent moves, copies, and deletes files, and downloads a world or a plugin folder to your disk. With the owner’s token, it runs shell commands in the server folder.
- **Permissions from the token**: a `viewer` token shows 19 tools that only read. Read-only mode hides every tool that writes. A change to the token’s permissions reaches the agent without a restart.
- **Singleplayer**: with the WorldAPI mod in your game, minecraft-mcp finds the open world on its own and follows you from world to world.
- **Your player name**: set it once, and “where am I?” refers to you.
- **Live events**: “tell me when Steve joins”.
- **Webhooks**: “send deaths to my Discord” sets up a webhook through WorldAPI. Telegram, Slack, Teams, and Google Chat work the same way.
- **Undo**: the agent reads a build before it changes it, and it removes what it placed when you ask.
- **Setup errors**: if the address, the token, or WorldAPI is missing, the agent says what is wrong and how to fix it.
- **Safe output**: game text, such as chat and signs, reaches the agent marked as data. Tools that destroy something say so, and the token never appears in the output.
- **Clients**: Claude Desktop in one click, or any MCP client over stdio or HTTP.

## Examples

<p align="center"><img src="https://raw.githubusercontent.com/MairwunNx/minecraft-mcp/master/media/screenshots/en/online.gif" width="760" alt="Claude Code over a Minecraft window, asked who’s online and whether the server lags: it calls minecraft-mcp twice and answers with TPS and tick time">
  <br><sub>Who’s online and whether the server lags, from the server’s own numbers</sub></p>

<p align="center"><img src="https://raw.githubusercontent.com/MairwunNx/minecraft-mcp/master/media/screenshots/en/lena.gif" width="760" alt="Asked where Lena is and what she’s doing: her coordinates and her AFK reason from Mo’Afks">
  <br><sub>Where a player is and what they’re doing, the AFK reason included</sub></p>

<p align="center"><img src="https://raw.githubusercontent.com/MairwunNx/minecraft-mcp/master/media/screenshots/en/bread.gif" width="760" alt="Asked to give everyone bread and set the time to morning: one command and one change to the world">
  <br><sub>Commands and changes to the world in one sentence</sub></p>

<p align="center"><img src="https://raw.githubusercontent.com/MairwunNx/minecraft-mcp/master/media/screenshots/en/boss.gif" width="760" alt="Asked to spawn an Epic zombie boss next to Lena: it finds her, then calls Mo’Bosses through WorldAPI">
  <br><sub>Other plugins’ actions too: a Mo’Bosses boss next to a player</sub></p>

## Get started

1. Install [WorldAPI](https://github.com/MairwunNx/minecraft-worldapi) 4.9.0 or newer on your Paper, Fabric, or NeoForge server, and make a token with `/worldapi token create agent`. Playing alone? Put the WorldAPI mod in your game and skip the address and the token: `claude mcp add minecraft -- npx -y @mairwunnx/minecraft-mcp`. The [Singleplayer](https://github.com/MairwunNx/minecraft-mcp/wiki/Singleplayer) page has the rest.
2. Add minecraft-mcp to your client. In Claude Desktop, open [minecraft-mcp.mcpb](https://github.com/MairwunNx/minecraft-mcp/releases/latest/download/minecraft-mcp.mcpb). In Claude Code, run:

   ```sh
   claude mcp add minecraft -e WORLDAPI_URL=http://localhost:8110/api/v1 -e WORLDAPI_TOKEN=your-token -- npx -y @mairwunnx/minecraft-mcp
   ```

3. Ask “what’s the server status?”. The [Installation](https://github.com/MairwunNx/minecraft-mcp/wiki/Installation) page covers Cursor, VS Code, and HTTP.

## Try it live

Moonlands, my hard survival server with friends, runs WorldAPI and lets anyone read it. Point the agent there without a token:

```sh
claude mcp add moonlands -e WORLDAPI_URL=https://minecraft.mairwunnx.com/worldapi/api/v1 -- npx -y @mairwunnx/minecraft-mcp
```

Then ask “who played the most on Moonlands this week?”. The server is at [minecraft.mairwunnx.com](https://minecraft.mairwunnx.com).

## Documentation

Everything else lives in the [wiki](https://github.com/MairwunNx/minecraft-mcp/wiki).

**For players and server owners**

- [Installation](https://github.com/MairwunNx/minecraft-mcp/wiki/Installation), then [Claude Desktop](https://github.com/MairwunNx/minecraft-mcp/wiki/Claude-Desktop), [Claude Code](https://github.com/MairwunNx/minecraft-mcp/wiki/Claude-Code), [Cursor](https://github.com/MairwunNx/minecraft-mcp/wiki/Cursor), or [Other clients](https://github.com/MairwunNx/minecraft-mcp/wiki/Other-clients)
- [Singleplayer](https://github.com/MairwunNx/minecraft-mcp/wiki/Singleplayer)
- [Configuration](https://github.com/MairwunNx/minecraft-mcp/wiki/Configuration)
- [Tokens and permissions](https://github.com/MairwunNx/minecraft-mcp/wiki/Tokens-and-permissions)
- [Tools](https://github.com/MairwunNx/minecraft-mcp/wiki/Tools)
- [Example prompts](https://github.com/MairwunNx/minecraft-mcp/wiki/Example-prompts)
- [Security](https://github.com/MairwunNx/minecraft-mcp/wiki/Security)
- [Troubleshooting](https://github.com/MairwunNx/minecraft-mcp/wiki/Troubleshooting)

**For developers**

- [Building from source](https://github.com/MairwunNx/minecraft-mcp/wiki/Building-from-source)
- [Architecture](https://github.com/MairwunNx/minecraft-mcp/wiki/Architecture)
- [Development](https://github.com/MairwunNx/minecraft-mcp/wiki/Development)
- [Releasing](https://github.com/MairwunNx/minecraft-mcp/wiki/Releasing)

## Related projects

- **[Moonlands](https://minecraft.mairwunnx.com)** – the hard-survival server where all of these run.
- **[WorldAPI](https://github.com/MairwunNx/minecraft-worldapi)** – REST and WebSocket API to the world, players, and stats of a Paper, Fabric, or NeoForge server.
- **[Allay](https://github.com/allay-ai/minecraft)** – an AI helper in the game: ask with `/ask`, right in the chat.
- **[Allay Server](https://github.com/allay-ai/server)** – the backend behind Allay.
- **[Mo’Joins](https://github.com/MairwunNx/mojoins)** – join and quit messages in each player’s language.
- **[Mo’Afks](https://github.com/MairwunNx/moafks)** – a safe AFK mode that doesn’t block the night.
- **[Mo’Bosses](https://github.com/MairwunNx/mobosses)** – monsters that spawn as bosses with classes, abilities, and loot.
- **[minecraft-exporter](https://github.com/MairwunNx/minecraft-exporter)** – Prometheus metrics from WorldAPI.
- **[minecraft-grafana](https://github.com/MairwunNx/minecraft-grafana)** – the Grafana dashboard for WorldAPI.

## Content disclosures

- **AI-generated code.** AI agents wrote much of the code.
- **For AI clients.** It runs inside your AI client and talks only to the WorldAPI you point it at. It runs no model itself.
- No telemetry, paid features, or ads.

> Made by Pavel Erokhin (Павел Ерохин), aka mairwunnx.
