// Starts the built server over stdio against a real WorldAPI and calls a few tools.
//   WORLDAPI_URL=... WORLDAPI_TOKEN=... node scripts/live-check.mjs [tool] [json args]
// Without arguments it runs a read-only tour. The token is passed through, never printed. The tour downloads a
// file and a folder into a temporary folder on this machine, and deletes it at the end.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const transport = new StdioClientTransport({
  command: "node",
  args: ["dist/index.js"],
  env: process.env,
  stderr: "inherit",
});
const client = new Client({ name: "live-check", version: "1.0.0" });
await client.connect(transport);

const { tools } = await client.listTools();
console.log(`${tools.length} tools: ${tools.map((tool) => tool.name).join(", ")}`);

const downloads = mkdtempSync(join(tmpdir(), "minecraft-mcp-live-"));
const calls = process.argv[2]
  ? [[process.argv[2], JSON.parse(process.argv[3] ?? "{}")]]
  : [
      ["setup_help", {}],
      ["get_server_status", {}],
      ["get_server_status", { include: ["startup"] }],
      ["list_plugins", {}],
      ["list_files", { depth: 2 }],
      ["list_files", { path: "plugins", pattern: "**/config.yml" }],
      ["list_files", { pattern: "*.properties", grep: "view-distance" }],
      ["read_file", { path: "server.properties", saveTo: join(downloads, "server.properties") }],
      ["read_file", { path: "plugins", pattern: "*.yml", saveTo: join(downloads, "plugins"), extract: true }],
      ["get_world", {}],
      ["get_world", { world: "world", include: ["respawn"] }],
      ["get_leaderboard", { statistics: ["playtime"] }],
      ["get_events", { limit: 3 }],
      ["get_entity_summary", { world: "world" }],
      ["locate", { kind: "structure", targets: ["village"], radius: 50 }],
    ];
const listed = new Set(tools.map((tool) => tool.name));
for (const [name, args] of calls) {
  if (!listed.has(name)) {
    console.log(`\n${name}: skipped, the token's permissions don't list it`);
    continue;
  }
  const result = await client.callTool({ name, arguments: args });
  const text = result.content.map((part) => part.text).join("");
  // Long answers show both ends: get_server_status puts the startup report last.
  const shown = text.length > 800 ? `${text.slice(0, 400)}\n…\n${text.slice(-400)}` : text;
  console.log(`\n${name}${result.isError ? " (error)" : ""}: ${shown}`);
}
const { resources } = await client.listResources();
console.log(`\nresources: ${resources.map((resource) => resource.uri).join(", ")}`);
const { prompts } = await client.listPrompts();
console.log(`prompts: ${prompts.map((prompt) => prompt.name).join(", ")}`);
// The admin prompts hand out their steps whatever the token: the first lines show the guide is there.
for (const [name, args] of [
  ["change_setting", { change: "view distance to 8" }],
  ["install_plugin", { plugin: "Chunky" }],
]) {
  const { messages } = await client.getPrompt({ name, arguments: args });
  const text = messages.map((message) => message.content.text).join("");
  console.log(`\n${name}: ${text.split("\n").slice(0, 2).join("\n")}…`);
}
await client.close();
rmSync(downloads, { recursive: true, force: true });
