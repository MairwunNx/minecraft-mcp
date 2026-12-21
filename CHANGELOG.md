# Changelog

## 5.2.2

Dependency updates: the MCP SDK 1.32.3, TypeScript 7.1.2, and Node 26.15.1 in the Docker image. Nothing changes in how the server works.

## 5.2.1

The npm package now comes straight from the release workflow through npm's trusted publishing, without a long-lived token, and its provenance links each version to the commit it was built from. Nothing changes in the server.

## 5.2.0

The agent now runs the server, not only looks at it: it finds a setting and changes it after showing you the diff, installs a plugin from Modrinth, moves and downloads files, runs a shell command, and waits out a restart to tell you how the server loaded. That's 52 tools with every permission, two more than before. It needs WorldAPI 4.9.0. With an older one, the agent hears so when a tool fails, and `setup_help` links the update for your platform.

### Settings and plugins

- 🧭 **Changes and plugins in the right order.** The agent follows one path to change a setting: find it, read it, show you the diff, write after your yes, apply it with a command or a restart, and check how the server loaded. It installs a plugin the same way: finds it on Modrinth for your server's version, asks you, uploads it with its dependencies, removes the old jar, and restarts. `list_files` with `guide` hands the steps to the agent, and the `change_setting` and `install_plugin` prompts start either job for you.
- 🔎 **The agent finds files itself.** `grep` in `list_files` searches every file under a folder and answers like `rg -n`, so “change the spawn radius” leads to `server.properties` in one call. `**` in `pattern` finds files by name across the whole tree.
- 🧾 **See the change before it lands.** `edit_file` takes `dryRun`: the agent shows you the diff and writes after your yes. Every write answers in text: the path, lines added and removed, the sha256, the diff, and an `Apply:` line with the command to run, like `lp reload`, or a restart. `content` writes a text file of any name, and `createFolders` makes its folder.
- 🩹 **Errors that point at the line.** A config that wouldn't parse shows its numbered lines with a caret under the spot, and `force` writes it anyway when you ask. An `oldText` that misses shows the closest lines and what differs, and one that matches twice says where.

### Files

- 🗂️ **Folders without the wall of JSON.** `list_files` answers in text, a line per file, several times shorter than before. `depth` opens subfolders, and a big folder like `world/region/` shows as one line with its file count, size, and extensions. `pattern` keeps files matching a glob, and `cursor` reads the next page.
- 📥 **Files and folders straight to your disk.** `read_file` with `saveTo` downloads a file as it is, or a folder and several `paths` as a zip, and `extract` unpacks it. The content never passes through the agent: the answer is one line with the path, the size, the number of files, and the sha256. A binary file read as text answers with its size and points at `saveTo`.
- 📦 **Move, copy, delete, and upload with `manage_files`.** One call runs up to 50 steps in order and stops at the first failure: move or rename, copy, delete, make folders, and upload. The server downloads a link itself, such as a plugin's jar from Modrinth, and a file from your machine streams from the disk with its sha256 checked. `extract` unpacks a zip, such as a data pack, into a folder. The answer is a line per step and an `Apply:` line, such as a restart for a new jar. The agent asks you before it deletes, replaces, or installs a jar.
- 🏠 **Local files stay where you let them.** Over HTTP, downloads and uploads need `MCP_FILES_DIR` and stay inside it. On stdio, it narrows them to one folder when you set it.
- ⏱️ **Big transfers run to their end.** A call to WorldAPI times out after 30 seconds of silence rather than 30 seconds in all, and never while an upload is still sending.

### Restarts and the shell

- 🔁 **Restarts the agent waits out.** `restart_server` with `wait` waits up to 50 seconds for the new server and answers how it loaded: the time, plugins that didn't enable, and errors and warnings by plugin. A countdown and the load often take longer, so the answer says where the restart stands, and `action: "wait"` keeps waiting without scheduling another. The agent sees progress while it waits. `get_server_status` with `include: ["startup"]` shows the same report any time, with the run before to compare.
- 🐚 **Shell commands with `run_shell`.** With `host:execute` and `shell.enabled: true` on the host, the agent runs a command in the server folder: check the disk, unpack an archive, run a script. The answer is a line like `exit 0, 1.2 s, /bin/sh` and the output, stdout and stderr together, and it says when WorldAPI cut the output. A command gets 50 seconds by default, and up to 10 minutes in a client that waits on progress, which the tool sends every 10 seconds. Singleplayer worlds don't have it.

### Setup

- 🔐 **`host:execute`.** minecraft-mcp knows WorldAPI's permission for code on the host. `setup_help` explains it: shell commands and jars need it, only `owner` has it, and shell commands also need `shell.enabled: true` on the host. With the permission, it checks whether the shell is on and says how to turn it on, and `run_shell` says so before a command goes anywhere.
- 🪧 **Errors that say what next.** `binary_file`, `invalid_syntax`, `file_exists`, `too_large`, `in_use`, and `shell_disabled` end with what the agent does next, outside the game-data fence.
- ⬆️ **An outdated WorldAPI is plain.** An endpoint or a field WorldAPI doesn't have yet points the agent at `setup_help`, and the agent learns at the start of a session that WorldAPI is older than it needs.

## 5.1.1

A security round: game text stays fenced on every path, and a singleplayer world's discovery file can't send calls anywhere but your own machine.

- 🧱 **A tighter fence.** Text can't close the `<game-data>` fence with a tag that has no dash, a space between the words, Cyrillic or Greek letters that look like Latin ones, or combining marks between the letters.
- 🧾 **Every WorldAPI error is fenced.** Errors of every tool and of every resource come fenced, since WorldAPI's message can quote a name or a line of a file. So do leaderboards, whose names players choose, and the Telegram chats `manage_webhook` lists, whose titles strangers choose.
- 🏠 **Singleplayer stays local.** A discovery file whose address carries a user name is skipped, and minecraft-mcp joins the world's address to each call instead of substituting it, so no character in the file can move a call to another host. A file whose process now belongs to another user of the computer counts as left behind by a crash. The permissions check and `wait_for_event` read a world's address and token together, so another world opening at that moment can't get the wrong token.
- ⚠️ **Honest hints.** `set_effects` and `set_advancement` are marked destructive: instant damage kills, and revoking takes back progress. Clients that ask before destructive tools now ask before these.

## 5.1.0

The agent reads chat the way a moderator does: private messages, local chat, several words at once, and the talk around a line. It needs WorldAPI 4.7.0. With an older one, the server warns at start, `words` finds nothing it should, and private messages fail.

- 💬 **Private and local chat.** `get_events` reads `player.whisper`, the private messages players send with `/msg` or `/r`, with `logs:read`, once the server's owner turns them on in WorldAPI (`events.whispers`). Chat lines a chat plugin kept to players nearby say `channel: local` and who heard them.
- 🔎 **Several words at once.** `words` finds events with any of them, or with every one through `match: "all"`, ignoring case and accents, so “алмаз” and “diamond” go in one call.
- 🕰️ **The talk around a line.** `around` reads the 5 minutes before and after a moment, oldest first.
- 👥 **A player's conversations.** With `player.whisper` in `types`, `player` also finds the private messages sent to that player.

## 5.0.1

- 🔒 **Safer HTTP transport.** Hono, which the MCP SDK serves HTTP through, moves to 4.13.21 and its patched advisories.

## 5.0.0

The agent calls plugins’ own actions and reads what their data takes, with 50 tools instead of 51 and schemas about a quarter smaller, so every session starts lighter. A round of fixes closes the ways a token or a game text could go where it shouldn’t. Three tools folded into others, so a prompt that names one needs its new form (below). It needs WorldAPI 4.6.0. With an older one, the server warns at start and `call_extension` fails.

- 🔌 **Plugins’ actions.** `call_extension` does what a plugin offers through WorldAPI, like spawning a boss or ending a player’s AFK, and `list_extensions` names each action with the permission and the body it needs. It appears with any of `world:write`, `players:write`, `players:moderate`, `server:control`, or `server:console`, and WorldAPI checks the action’s own.
- 📋 **What plugins’ data takes.** `list_extensions` shows each resource’s parameters and the shape of its answer (WorldAPI 4.5.0), so `read_extension` gets it right the first time.
- 🪶 **Lighter schemas.** Tool schemas are about 25 % smaller. The webhook how-to left `manage_webhook`’s description: `list_webhooks` with `options` hands it out as `guide`, and the resource `worldapi://guide/webhooks` holds it too.
- 🧩 **Fewer tools.** `set_world` force-loads `chunks`, a list. `list_tokens` reads the audit log with `audit`. `get_server_status` shows a pending restart with `include: ["restart"]`, so read-only mode sees it too.
- 🔄 **A changed token needs no restart.** minecraft-mcp reads the token’s permissions again every 5 minutes, after WorldAPI answers `invalid_token` or `missing_scope`, and when another singleplayer world opens. Tools appear and disappear through `tools/list_changed`, and the log says “Permissions changed”.
- 🚚 **Several players at once.** `teleport_player` takes `players`, a list, and answers each on its own.
- 🧾 **No hidden work.** Tools that take several steps, such as `run_command`, `set_effects`, `set_world`, and `manage_access`, answer what ran, what failed and why, and what didn’t run, so the agent never repeats a step that worked.
- ⏳ **`wait_for_event`** waits 50 seconds by default, under the minute after which clients built on the MCP SDK give up, and stops as soon as you cancel the call.

### Fixes

- 🔒 **No server token in singleplayer.** Without `WORLDAPI_URL`, minecraft-mcp uses only the open world’s own token, and sends it only to that world’s address. Before, a `WORLDAPI_TOKEN` left in your shell went to whatever listened on 127.0.0.1:8110 while no world was open.
- 🔒 **Discovery files are checked.** A file in `~/.worldapi/local` counts only with every field in place and an address on this machine, so it can’t send calls and a token elsewhere.
- 🔒 **More game data is fenced.** The resources for events, the console, players online, and server status come fenced as data, and so do the errors of tools that read game text, since WorldAPI’s message can repeat a name it didn’t find. The fence also catches look-alike tags: fullwidth brackets, other dashes, and invisible characters.
- 🔒 **Paths stay paths.** Plugin paths, and every value that goes into a WorldAPI path, such as a player, a world, or a script id, refuse `.` and `..`, which could reach another endpoint.
- 🔒 **HTTP is stricter.** `MCP_HTTP_TOKEN` must come as `Authorization: Bearer …` and is compared in constant time. Only `/mcp` answers.
- ⚠️ **Honest hints.** `set_player_property`, `update_entity`, and `call_extension` now say they can destroy something, so clients ask you first.
- A WebSocket frame that isn’t JSON, such as a proxy’s error page, no longer stops the server.
- Every WorldAPI call gives up after 30 seconds with the code `timeout`, instead of hanging on a frozen server.
- Over HTTP, a session the server doesn’t know answers 404, so clients start a new one after a restart. Sessions idle for 30 minutes close.
- Resources read the token at every read, like tools, so they follow you from one singleplayer world to the next. The event feed forgets the previous world’s events after the switch.

### Breaking changes and migration

The wiki’s [Tools](https://github.com/MairwunNx/minecraft-mcp/wiki/Tools#tools-from-before-50) page has the table. In short:

- `get_audit_log`: `list_tokens` with `audit`, which takes its `actor`, `limit`, and `cursor`.
- `force_load_chunk`: `set_world` with `chunks`, a list of `{ x, z, forceLoaded }`, where `x` and `z` were `chunkX` and `chunkZ`.
- `restart_server` with `action: "status"`: `get_server_status` with `include: ["restart"]`.

## 4.2.1

- 📝 **Clearer tools.** Every parameter says in a few words what it takes, with units, defaults, and coordinate kind, and tools that overlap say which one to pick, so the agent makes fewer wrong calls.

## 4.2.0

Connect the server to Discord or Telegram by asking, undo what the agent built, and a clear answer when the setup is wrong. It needs WorldAPI 4.3.0; with an older one, the server warns at start and the new tools fail.

- 📣 **Webhooks.** `list_webhooks` and `manage_webhook` connect Discord, Slack, Telegram, Microsoft Teams, Google Chat, or a JSON URL: pick events, a language, and your own wording, then test, pause, or delete. For Telegram the agent finds the chat after you write /start to your bot. Needs `webhooks:manage`.
- 🧭 **`setup_help`.** Always there, even without a token: it checks the connection and says what to fix: no singleplayer world open, WorldAPI out of reach or not installed (with download links for Paper, Fabric, and NeoForge), a wrong address, a missing, rejected, or too weak token, or read-only mode. Errors that mean a setup problem point the agent to it.
- 🧱 **Read an area.** `get_block` takes `area`: every block in a box, the states with counts, and a map per height for small boxes, so the agent sees a build or a farm before changing it. `spawns` adds where monsters could spawn.
- ↩️ **`undo_change`** lists the changes made through WorldAPI and takes one back: blocks and containers, as they were. `set_blocks` with a box answers its change id.
- 📚 **`search_registry`** finds exact ids: items, blocks, entities, effects, enchantments, biomes, structures, sounds, and more, mods' included.
- 🔎 **`get_events` searches by text**, chat included, in any language.
- 51 tools instead of 46, and 19 instead of 17 for a `viewer` token.

## 4.1.1

- 📦 **Dependencies.** The MCP SDK moves to 1.32.2, with its fixes for transport types and for registering tools after the server connects.

## 4.1.0

minecraft-mcp works with WorldAPI's new Fabric and NeoForge mods, on a dedicated server and in the world you play alone. It needs WorldAPI 4.2.0; with an older one, the server warns at start.

- 🎮 **Singleplayer without setup.** Leave out `WORLDAPI_URL`, and minecraft-mcp finds the singleplayer world open on this computer with the WorldAPI mod, its address and token included. It looks again on every call, so it follows you from world to world, and while no world is open, tools answer `no_world` with a hint to open one. `WORLDAPI_LOCAL_DIR` points it at another folder than `~/.worldapi/local`.
- 👀 **What you're looking at.** `get_player` takes `target` in `include`: the block and the entity in a player's line of sight, and where their eyes are.
- 🧭 **It knows where it runs.** `get_server_status` shows WorldAPI's `platform`, `side`, `lan`, `cheats`, and `paused`. On the mods the agent learns that worlds are `overworld`, `the_nether`, and `the_end`, and in singleplayer that you are the world's owner and the player it talks about.
- 📜 **No scripts where they don't run.** On Fabric and NeoForge the four Java script tools stay out of the list, since WorldAPI runs scripts on Paper only.
- 📦 **The address is optional** in the Claude Desktop bundle and the MCP Registry entry, for singleplayer.

## 4.0.1

- 🔒 **Operators need the console.** WorldAPI 4.1.1 makes `server:console`, not `players:moderate`, the permission for making or unmaking operators, since an operator may run every command, `/worldapi` among them. `manage_access` says so, and with a token that lacks `server:console` it refuses `operators` before calling WorldAPI. Its other parts keep working for moderators.

## 4.0.0

Fewer, stronger tools: 46 instead of 73, and 17 instead of 29 for a `viewer` token. Related tools became one, and most take several targets at once, so the agent reads fewer schemas and makes fewer calls. It needs WorldAPI 4.1.0, which serves the command catalog; with an older one, the server warns at start.

- 🔎 **The server's commands.** `search_commands` searches every command the server has, the game's, the server's, and each plugin's, Brigadier ones included: its aliases, the plugin that owns it, its description, and its usage, several words at once, or one plugin's list. It needs WorldAPI's new `commands:read` (the `moderator` group has it) or `server:console`.
- ⌨️ **Several commands in one call.** `run_command` takes `commands` and runs them in order, each with its output. Its description now says plainly that the console changes the world like an operator would.
- 🧱 **Batches.** `get_block` reads up to 16 positions, and leaves out `y` for the column's surface. `set_blocks` places up to 64 blocks or fills a box. `get_player` reads up to 10 players. `send_message`, `set_advancement`, and `get_leaderboard` take lists too.
- 🎒 **One tool for items.** `edit_items` gives, sets, takes (new: some items from a slot), or clears items in a player's inventory, ender chest, or a container block.
- 🌍 **One tool to change a world.** `set_world` sets the time, weather, difficulty, PvP, game rules, the border, the world's own spawn, and the server's respawn point in one call, and answers only with what it could change, not every game rule.
- 🛡️ **One tool for access.** `manage_access` changes the whitelist, operators, bans, and pardons, and kicks players.
- `list_tokens` adds the groups and every permission with `groups`. `restart_server` tells whether a restart is pending with `action: "status"`.

### Breaking changes and migration

Tools were renamed or folded into others. The wiki's [Tools](https://github.com/MairwunNx/minecraft-mcp/wiki/Tools#tools-from-before-40) page has the whole table; in short:

- `get_system`: `get_server_status` with `include: ["host"]`; its `detail` is now `include: ["performance"]`.
- `get_chat`: `get_events` with `types: ["player.chat"]`.
- `list_worlds`, `get_spawn`: `get_world` without `world`, and with `include: ["respawn"]`; `ruleDetails` and `size` are `include: ["rules", "size"]`.
- `set_spawn`, `set_gamerule`, `set_world_border`: `set_world` with `respawn`, `rules`, and `border`.
- `get_biome`, `get_highest_block`: `get_block` with `positions`.
- `get_chunk`: `list_chunks` with `chunk`. `get_entity`: `list_entities` with `uuid`. `list_online_players`: `list_players` with `online: true`.
- `set_block`, `fill_blocks`: `set_blocks`.
- `give_item`, `edit_inventory`, `edit_container`: `edit_items`.
- `get_player_statistics`, `get_player_advancements`, `check_permission`: `get_player` with `statistics`, `advancements`, and `permission`.
- `get_aggregates`: `get_leaderboard` without `statistics`, which now takes a list instead of `statistic`.
- `broadcast`: `send_message` without `players`; `send_message` takes `players` instead of `player`.
- `manage_whitelist`, `set_operator`, `manage_bans`, `kick_player`: `manage_access`.
- `stop_server`: `restart_server` with `action: "stop"`; `cancel: true` is `action: "cancel"`.
- `list_configs`: `list_files` with `configs: true`.
- `set_config_values`, `write_file`: `edit_file` with `values` or `content`; its single `oldText` and `newText` are now `edits`.
- `get_java_script`: `list_java_scripts` with `id`.
- `run_command` takes `commands`, a list, instead of `command`. `set_advancement` takes `keys` instead of `key`.

## 3.1.1

A security release.

### Security

- 🔒 **No DNS rebinding on loopback HTTP.** With `--http` on 127.0.0.1 and no `MCP_HTTP_TOKEN`, a web page could point its own domain at your machine and call every tool with your WorldAPI token. The server now answers only requests whose `Host` and `Origin` name this machine; others get 403. With `MCP_HTTP_TOKEN` nothing changes.
- 🔒 **The game-data fence holds.** Text inside it can no longer close or open it with another spelling of the tag, such as `</GAME-DATA>` or `</ game-data >`.
- 🔒 **More text is fenced as data.** `get_audit_log` (anyone on the internet picks the name of a failed panel sign-in), `get_access` (ban reasons), `list_plugins` and `get_server_status` (descriptions from plugin and data pack authors), `get_recipes`, and `get_player_advancements` now come fenced, so the agent reads that text as data, not instructions.
- 📦 body-parser, fast-uri, and ip-address, which the MCP SDK pulls in, moved past their published advisories.

## 3.1.0

- 📍 **The spawn point.** `get_spawn` tells where players join and respawn without a bed, with the respawn radius and spawn protection; `set_spawn` moves it, to another world too. `set_world` now says its `spawn` is that world's own point for teleports. Needs WorldAPI 3.3.0, which the server now expects.

## 3.0.1

- The agent learns what its token can’t do. When a token lacks a permission, such as `players:write` for chat messages, the server’s instructions say so and name the group that would, so the agent tells the user instead of searching for a tool that isn’t there.
- The MCP Registry entry keeps its description under the registry’s 100 characters.

## 3.0.0

minecraft-mcp follows WorldAPI 3.0: permissions instead of scopes, configs and logs, containers, and one call for a whole player. It needs WorldAPI 3.0.0; with an older one, the server warns at start and many tools fail.

- **Permissions decide the tools.** WorldAPI 3.0 replaces the five scopes with permissions such as `server:read`, `players:private`, `logs:read`, and `files:write`, bundled into the groups `viewer`, `moderator`, `admin`, and `owner`. Each tool asks for the permission its endpoint checks, so a token sees exactly what it can use: a `viewer` token gets 28 tools that only look.
- **Configs and logs.** `list_configs`, `list_files`, and `read_file` read the server’s and plugins’ configs and the console logs: numbered lines a page at a time, the last lines, or grep with context, gzipped logs too. With `files:write`, `edit_file` replaces exact text, `set_config_values` sets keys by dotted path and keeps YAML comments, and `write_file` replaces a whole file. Writes take the sha256 `read_file` shows, so they fail if the file changed meanwhile. File text is fenced as game data.
- **A whole player in one call.** `get_player` takes `include`: inventory, ender chest, effects, deaths, sessions, statistics, and advancements.
- **Chests.** `get_block` shows a container’s slots, `find_containers` finds chests near a point that hold an item, and `edit_container` gives, sets, clears a slot, or empties a container.
- **Entities without the flood.** `get_entity_summary` counts entities by type and names the busiest chunks; `list_entities` pages by 25 and filters by name and chunk; `get_entity` adds villager trades, leashes, and spawn reasons.
- **More of the server.** `get_server_status` with `detail` adds the JVM (memory pools, garbage collection, threads) and lists data packs; `get_system` shows the host’s CPU, memory, disk, and container limits; `stop_server` stops with a countdown like `restart_server`; `get_chat` reads chat history; `list_tokens` and `get_audit_log` show WorldAPI’s tokens and what they changed.
- **Live console.** `wait_for_event` waits for `server.console` lines and `player.chat`, and the new `worldapi://server/console` resource keeps the newest console lines, for tokens with `logs:read`.
- `limit` 0 on paged lists answers only the total.
- Zod 4.6.7 inside, and built with TypeScript 7.
- The GitHub release also carries `minecraft-mcp.mcpb`, so [releases/latest/download/minecraft-mcp.mcpb](https://github.com/MairwunNx/minecraft-mcp/releases/latest/download/minecraft-mcp.mcpb) always downloads the newest Claude Desktop bundle.

### Breaking changes and migration

- **Tokens.** Old scope names don’t count any more: tools appear by WorldAPI 3 permissions. WorldAPI 3 keeps old tokens working by mapping `read` to its 2.x meaning, `write:world` to `world:write`, `write:players` to `players:write`, and `admin` to the `admin` group, so most tokens need nothing. `admin` no longer includes changing files: give `files:write` (or the `owner` group) on purpose.
- **Removed tools:**
  - `get_player_inventory`, `get_player_effects`, and `get_player_sessions`: use `get_player` with `include` `inventory`, `enderchest`, `effects`, or `sessions`; older sessions are `player.join` and `player.leave` in `get_events`.
  - `locate_structure` and `find_nearby`: use `locate` with `kind` `structure`, `biome`, or `block` and `targets`.
- **Changed permissions.** `get_server_log` needs `logs:read`, `run_command` needs `server:console`, `save_worlds` and `restart_server` need `server:control`, and the whitelist, operator, ban, and kick tools need `players:moderate`. `broadcast` moved to `players:write`.
- `list_entities` now returns 25 entities unless you ask for more.

## 2.2.0

- **Agents read what other plugins share.** WorldAPI 2.3.0 lets plugins share their own data, and two new tools reach it, whatever the server runs: `list_extensions` shows which plugins share what, and `read_extension` reads one of their resources, such as a plugin’s leaderboard or a player’s card. Their events come through `get_events` and `wait_for_event` like any other type.
- `get_leaderboard` knows the `tamed` preset of WorldAPI 2.4.0: animals each player has tamed.
- Needs WorldAPI 2.3.0 for those two; with an older one, the server warns at start and the rest works as before.

## 2.1.1

- The npm page no longer carries the Moonlands invitation; it stays on GitHub. Nothing else changed.

## 2.1.0

- **Agents see what an item really is.** `get_player_inventory`, `get_block`, and `get_entity` now explain the item detail WorldAPI 2.1.0 sends: enchantments stored in books, attack damage and armor attributes, potion and tipped arrow effects, armor trims, dye colors, anvil repair cost, book titles, fireworks, and what’s inside shulker boxes and bundles. Ask “which of my swords hits hardest?” or “what’s in the shulker in my ender chest?” and get a real answer.
- With WorldAPI 2.0.0 everything still works; the items just carry less.

## 2.0.0

minecraft-mcp goes public: MIT-licensed, on npm as `@mairwunnx/minecraft-mcp`, in the MCP Registry as `com.mairwunnx/minecraft-mcp`, and as a one-click bundle for Claude Desktop. It needs WorldAPI 2.0.0 and warns at start when the plugin is older.

- **Fewer, broader tools: 59 instead of 78.** Related actions share one tool, so agents pick faster:
  - `set_world` replaces `set_time`, `set_weather`, `set_difficulty`, `set_pvp`, and `set_world_spawn`.
  - `get_world` now carries the border, game rules, and size; `get_world_border` and `get_gamerules` are gone.
  - `manage_bans` replaces the four ban and pardon tools, and `get_access` reads the whitelist, operators, and bans at once.
  - `world_effect` replaces lightning, explosions, sounds, and particles.
  - `edit_inventory`, `set_effects`, and `set_advancement` replace their add, remove, and clear tools; `get_player_inventory` reads the ender chest too.
  - `get_server_status` takes `detail` instead of a separate `get_performance`; `get_leaderboard` lists the boards when no statistic is given; `get_java_script` shows the script’s log.
- **New tools:** `find_nearby` (blocks and biomes), `get_recipes`, `get_server_log`, `restart_server` with a countdown, and `wait_for_event` for live events. `remove_entity` clears many entities by type and area, and `list_chunks` sorts by load.
- **`WORLDAPI_PLAYER`** tells the agent who “I” and “me” are, and player tools default to that player.
- **New prompts:** `investigate_lag`, `investigate_grief`, and `new_player_guide`.

## 1.0.0

- The first version: tools for the server, worlds, blocks, entities, players, leaderboards, and Java scripts over WorldAPI, picked by the token’s scopes; resources and prompts; stdio and Streamable HTTP.
