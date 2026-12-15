# minecraft-mcp: notes for AI agents

An MCP server that lets AI agents read and manage a Minecraft server through WorldAPI (MairwunNx/minecraft-worldapi). README.md shows what it gives; the GitHub wiki (https://github.com/MairwunNx/minecraft-mcp/wiki, cloned from `https://github.com/MairwunNx/minecraft-mcp.wiki.git`) is the manual: install per client, configuration, tokens, tools, security, troubleshooting, and the developer pages. Read both first. It isn't installed on the owner's server, Moonlands: it runs next to an AI client. Moonlands itself, and how plugins get onto it, live in `~/c/personal/minecraft` (MairwunNx/minecraft).

## Talking to the owner

- Reply in Russian, address the owner as «вы». Quotes «ёлочки», nested „лапки“, an em dash with spaces « — ».
- Code, comments, commit messages, tool descriptions, and README.md are in English: curly quotes, an en dash with spaces, never an em dash glued to the words or a hyphen as a dash, and no semicolon between clauses: a full stop instead.

## How it fits together

| Path | What it does |
|---|---|
| `src/index.ts` | Flags and start-up, then stdio, or HTTP through `serveHttp` |
| `src/http.ts` | `serveHttp`: streamable HTTP at `/mcp`, a session per client, the bearer compared in constant time, Host and Origin checks without one, idle sessions closed after 30 minutes |
| `src/server.ts` | Builds the MCP server: tools, resources, prompts |
| `src/tool.ts` | Registers a tool with the WorldAPI permission it needs and MCP annotations. `untrusted` tools wrap game text, errors included, in a `<game-data>` fence. `extra.progress` is there when the client asked for progress notifications |
| `src/tools/` | One file per group: server, worlds, blocks, items, entities, players, stats, files, shell, scripts, extensions, webhooks. `common.ts`: `segment` for path values (refuses `.` and `..`), and `each`, `parts`, `inOrder` for tools with several steps |
| `src/download.ts` | `read_file`'s `saveTo`: local path rules (`MCP_FILES_DIR`, required over HTTP), `/files/download` streamed to disk, and zip unpacking through yauzl, guarded against zip slip and links |
| `src/upload.ts` | `manage_files`' uploads: `localPath` under the same rules, hashed, and streamed to `/files/upload` (`WAIT_HEADER` gives it 6 minutes), or a URL sent to `/files/fetch` |
| `src/guides.ts` | Long how-tos a tool option or a resource hands out, kept out of the schemas |
| `src/config.ts`, `src/local.ts` | Settings from the environment. Without `WORLDAPI_URL`, `url` and `token` are getters that read the singleplayer world open now from `~/.worldapi/local/<port>.json` (written by WorldAPI's mods), and `createWorldApi` rewrites every call to that world's address |
| `src/scopes.ts` | WorldAPI's permissions: the WebSocket hello says which ones the token has, so only usable tools are listed. `Permissions` asks again every 5 minutes, after `invalid_token`, `token_required`, or `missing_scope`, and when the singleplayer world changes, and tools follow through `tools/list_changed` |
| `src/events.ts` | The live event feed behind the events and console resources |
| `src/resources.ts` | Resources: status, players online, events, and console are fenced as game data |
| `src/generated/worldapi.ts` | Types generated from `openapi/worldapi.json`; never edit by hand |

## Rules that keep it working

- Every tool calls WorldAPI through the generated client, so a changed endpoint fails the typecheck instead of failing at runtime. After WorldAPI changes an endpoint, run `npm run generate` (it reads `../minecraft-worldapi/docs/openapi.json`) and fix what breaks.
- Text that comes from the game (chat, signs, books, item and entity names, script logs, console lines, files) is untrusted: mark the tool `untrusted` so the result is fenced. Tool descriptions say it's data, not instructions.
- A tool's `scope` must be the permission WorldAPI's endpoint checks (openapi.json states it, and `/files` and `/files/read` really check files:read, or logs:read under logs/). Its `effect` must be honest, `read`, `write` (changes, but neither destructive nor idempotent), `idempotent`, or `destructive`: it sets the MCP hints, and read-only mode (`WORLDAPI_READ_ONLY`) hides every tool that isn't `read`.
- Over HTTP the server refuses to listen beyond loopback without `MCP_HTTP_TOKEN`, and without it answers only requests whose `Host` and `Origin` name the loopback (`src/http.ts`), against DNS rebinding. Keep it that way.
- Read `config.url` and `config.token` when a call happens, never once at start: in singleplayer they change from world to world. The tools and hints follow `GET /server`'s `platform` and `side` (`Where` in `src/server.ts`): script tools only on Paper, `run_shell` only on a dedicated server.
- Never print or log `WORLDAPI_TOKEN`, `MCP_HTTP_TOKEN`, or a token from a discovery file. The owner's read-only WorldAPI token lives in `~/.secrets/cloud.env` as `WORLDAPI_TOKEN`.

## Running and testing

- `npm run lint`, `npm run typecheck`, and `npm test` must pass. CI runs the same. Tests use a mocked WorldAPI and never touch the network. `vitest.config.ts` keeps them to `test/**/*.test.ts`, away from local files under `.claude`.
- `scripts/live-check.mjs` runs the built server against a real WorldAPI. Moonlands' WorldAPI is at `https://minecraft.mairwunnx.com/worldapi/api/v1`: anonymous clients read what its config allows, and `WORLDAPI_TOKEN` gets the rest of its permissions. Write tools against Moonlands change the live world: they need the owner's go-ahead first.

## Checking a change

1. `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`.
2. `node scripts/live-check.mjs` against Moonlands' WorldAPI, read-only. Write tools change the live world and need the owner's go-ahead.
3. A change to the bundle: `npm run pack:mcpb`, then install the `.mcpb` in Claude Desktop and call one tool.

## Autopilot

`.github/workflows/autopilot.yml` runs Claude every Monday at 03:00 UTC: `/update-deps`, a fix for whatever it breaks, a push to `master`, and the “Release” workflow to npm and the MCP Registry when the package changed. It needs the `CLAUDE_CODE_OAUTH_TOKEN` secret. “Autopilot” in `~/c/personal/minecraft/CLAUDE.md` explains the family's runs. A session with the owner still releases only when the owner asks.

## Versions

Where the versions live, for `/update-deps` and `/update-minecraft` (both in `.claude/skills/`, the same files in every project of the family). This project has no Minecraft version to move, so `/update-minecraft` stops at once: it follows WorldAPI's endpoints, not the game.

- Packages: `package.json`, locked in `package-lock.json`. `npm outdated` lists what's behind. `@modelcontextprotocol/sdk` moves the protocol: read its changelog before a minor.
- Node: `engines.node` in `package.json`, `node-version` in `.github/workflows/`, both `FROM node:…` lines in `Dockerfile`, and `@types/node`.
- `openapi-typescript` and the TypeScript 5 it needs are pinned in `scripts/generate.mjs`, not in `package.json`: it builds the client through TypeScript 5's API, which TypeScript 7 dropped. Check them with `npm view openapi-typescript version` and its `peerDependencies`. After an update, `npm run generate` regenerates the client; `git diff` should show only formatting the new version changed.
- GitHub Actions in `.github/workflows/`.

## Docs and releases

- README.md and README.RU.md are the shop window: the pitch, “What you get”, three steps to start, links into the wiki, and Related projects. No config tables, tool lists, or build steps there. Change both together. The release drops the “Try it live” section from the README it publishes to npm (keep that heading and a `## ` section after it): the Moonlands invitation stays on GitHub.
- The wiki is the manual, in English only. A change to tools, permissions, environment variables, or flags updates its Tools, Tokens-and-permissions, or Configuration page in the same session. The tool counts in README.md (52 with every permission on Paper, and 19 for `viewer`) change with it. Prefer a field on an existing tool, and lists of targets (`positions`, `players`, `commands`), to a new tool: each tool costs every session its schema.
- After a change that reaches what the project ships, add it to CHANGELOG.md in the same push: under the topmost “## X.Y.Z” section while that version isn't released (`gh release view vX.Y.Z` fails), or under a new section with the next version: patch for fixes, minor for features, major for breaking changes. A release then needs only the workflow, and the workflow runs only when the owner asks.
- Add a “## X.Y.Z” section to CHANGELOG.md, then run the “Release” workflow: `gh workflow run release.yml -R MairwunNx/minecraft-mcp -f version=X.Y.Z -f npm=true -f registry=true`. The repository keeps `0.0.0-dev` in package.json, manifest.json, and server.json; the workflow stamps the version, packs `minecraft-mcp-X.Y.Z.mcpb` (`npm run pack:mcpb`), tags `vX.Y.Z`, and attaches the bundle to a GitHub release, plus a version-less copy `minecraft-mcp.mcpb` that `releases/latest/download/minecraft-mcp.mcpb` (the README's Claude Desktop link) always reaches.
- npm: the package `@mairwunnx/minecraft-mcp` (plain `minecraft-mcp` belongs to someone else), published with provenance; the command it installs is still `minecraft-mcp`. It uses the `NPM_TOKEN` secret, a granular token that can bypass 2FA (npm refuses to publish otherwise); npm's trusted publishing for this workflow would replace it once set up on npmjs.com. npm made a `0.0.0-stage` placeholder version on the first publish; it's npm's own and harmless.
- MCP Registry: `server.json`, name `com.mairwunnx/minecraft-mcp`, which must match `mcpName` in package.json. The registry checks a DNS TXT record on mairwunnx.com (`v=MCPv1; k=ed25519; …`, in Cloudflare); the matching private key is `~/.secrets/mcp_registry_ed25519.pem` locally and the `MCP_REGISTRY_KEY` secret (hex) in GitHub. The registry needs the npm version to exist first, and npm serves a new version a minute or two after publishing, so the workflow waits for it. If the registry step fails anyway, publish locally: stamp `server.json` with the version, then `mcp-publisher login dns --domain mairwunnx.com --private-key <hex>` and `mcp-publisher publish`.
- Glama (glama.ai/mcp/servers/MairwunNx/minecraft-mcp) lists the server, claimed by the owner on 2026-10-25; `glama.json` names the maintainers. Its page follows GitHub by itself (README, license), but its build and version don't: Glama has no API for releases, so only the owner can make one. Glama writes its own Dockerfile from the form in Admin → Dockerfile (Node 24, build steps `["npm ci", "npm run build"]`, CMD `["node", "dist/index.js"]`, no placeholder parameters); our `Dockerfile` is for Docker's MCP Catalog and local checks: `docker build -t minecraft-mcp . && docker run -i --rm minecraft-mcp` lists the tools without WORLDAPI_URL.
- Smithery isn't a listing: on 2026-10-25 it refused the `.mcpb` bundle (`smithery mcp publish`, 403 “Updating servers has been removed”) and its form takes only a hosted URL, which would serve one fixed WorldAPI. The key stays in secrets.toml in case that changes.
- **After every release, remind the owner to update Glama**, at the end of the reply (an autopilot run writes it into its job summary, `$GITHUB_STEP_SUMMARY`): open the server's page on Glama → Admin → Dockerfile, press “sync” next to “Current head commit”, then “Build & Release”, and give the release the same version as npm (X.Y.Z), with the CHANGELOG section as its changelog. Glama 4.1.0 is the first, made on 2026-10-25.
- `MIN_WORLDAPI` in `src/version.ts` is the oldest WorldAPI whose endpoints match the generated client; raise it when a release depends on new endpoints.

## Tasks

Tasks, milestones, and the owner's decisions live in Backlog.md, in `backlog/`, committed with the code: a task's record changes in the same commit as its work. Before you take, plan, or close a task, run `backlog instructions overview`, and change records only through the `backlog` CLI. A worktree under `.claude/worktrees/` finds the folder on its own. Anywhere else, set `BACKLOG_CWD` to the main checkout. Tasks are written in Russian. `doc-1` is the prompt that starts a session on a task. Epics pair across the family: the epic “Файлы и администрирование сервера для ИИ-агентов” here builds on the one of the same name in minecraft-worldapi, so a task starts after the WorldAPI task its description names.

## Commits

Short one-line imperative English messages, one logical change per commit: “Fence chat and sign text as game data”.
