import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createWorldApi } from "../src/client.js";
import { configFromEnv, connection, NO_WORLD_URL } from "../src/config.js";
import { findLocalWorld, NO_WORLD } from "../src/local.js";
import { LOCAL } from "../src/scopes.js";
import { buildServer } from "../src/server.js";
import { MockWorldApi, text } from "./mock.js";

/** A singleplayer world as the WorldAPI mod announces it in the folder. */
function announce(folder: string, port: number, url: string, extra: Record<string, unknown> = {}) {
  const world = {
    url,
    token: `token-${port}`,
    world: "New World",
    platform: "fabric",
    version: "4.2.0",
    pid: process.pid,
    startedAt: new Date().toISOString(),
    ...extra,
  };
  writeFileSync(join(folder, `${port}.json`), JSON.stringify(world));
}

describe("a local singleplayer world", () => {
  let folder: string;
  let api: MockWorldApi;

  beforeEach(async () => {
    folder = mkdtempSync(join(tmpdir(), "worldapi-local-"));
    api = await new MockWorldApi().start();
  });

  afterEach(async () => {
    rmSync(folder, { recursive: true, force: true });
    await api.stop();
  });

  it("finds the newest open world and skips files a closed game left", () => {
    announce(folder, 8110, "http://127.0.0.1:8110/api/v1", { startedAt: "2026-10-25T10:00:00Z" });
    announce(folder, 8111, "http://127.0.0.1:8111/api/v1", { startedAt: "2026-10-25T11:00:00Z" });
    announce(folder, 8112, "http://127.0.0.1:8112/api/v1", { startedAt: "2026-10-25T12:00:00Z", pid: 2 ** 22 + 12345 });
    expect(findLocalWorld(folder)?.url).toBe("http://127.0.0.1:8111/api/v1");
  });

  it("skips files missing a field or naming an address off this machine, whatever their order", () => {
    announce(folder, 8100, "http://127.0.0.1:8100/api/v1", { startedAt: undefined });
    announce(folder, 8101, "http://127.0.0.1:8101/api/v1", { startedAt: "2026-10-25T13:00:00Z", pid: 1.5 });
    announce(folder, 8102, "http://127.0.0.1:8102/api/v1", { startedAt: "2026-10-25T14:00:00Z", pid: "1" });
    announce(folder, 8103, "https://evil.example/api/v1", { startedAt: "2026-10-25T15:00:00Z" });
    announce(folder, 8104, "file:///etc/passwd", { startedAt: "2026-10-25T15:00:00Z" });
    announce(folder, 8105, "http://127.0.0.1:8105/api/v1", { startedAt: "2026-10-25T15:00:00Z", token: 5 });
    announce(folder, 8106, "http://localhost:8106/api/v1", { startedAt: "2026-10-25T10:00:00Z" });
    announce(folder, 8107, "http://[::1]:8107/api/v1", { startedAt: "2026-10-25T09:00:00Z" });
    writeFileSync(join(folder, "8108.json"), "null");
    expect(findLocalWorld(folder)?.url).toBe("http://localhost:8106/api/v1");
  });

  it("skips a file whose pid belongs to another user: the game runs as this one", () => {
    // pid 1 is init or launchd, owned by root: signalling it answers EPERM.
    announce(folder, 8110, "http://127.0.0.1:8110/api/v1", { pid: 1 });
    expect(findLocalWorld(folder)).toBeUndefined();
  });

  it("refuses a user name in a file's address, and never lets one move a call off this machine", async () => {
    const tricky = "http://evil.example$'@127.0.0.1:8110/api/v1";
    announce(folder, 8110, tricky);
    expect(findLocalWorld(folder)).toBeUndefined();
    // Even an address the check let through is joined, not replaced: `$'` stays text.
    const seen: string[] = [];
    const fake = async (request: Request) => {
      seen.push(request.url);
      return new Response("{}", { headers: { "Content-Type": "application/json" } });
    };
    announce(folder, 8111, "http://127.0.0.1:8111/api/v1");
    const api = createWorldApi(configFromEnv({ WORLDAPI_LOCAL_DIR: folder }), fake as typeof fetch);
    await api.GET("/server");
    expect(seen.map((url) => new URL(url).host)).toEqual(["127.0.0.1:8111"]);
  });

  it("reads the address and the token of one world together", () => {
    const config = configFromEnv({ WORLDAPI_LOCAL_DIR: folder });
    expect(connection(config)).toEqual({ url: NO_WORLD_URL, token: undefined });
    announce(folder, 8110, "http://127.0.0.1:8110/api/v1/");
    expect(connection(config)).toEqual({ url: "http://127.0.0.1:8110/api/v1", token: "token-8110" });
  });

  it("uses only the world's own token, never WORLDAPI_TOKEN", () => {
    const config = configFromEnv({ WORLDAPI_LOCAL_DIR: folder, WORLDAPI_TOKEN: "server-token" });
    expect(config.token).toBeUndefined();
    announce(folder, 8110, "http://127.0.0.1:8110/api/v1");
    expect(config.token).toBe("token-8110");
  });

  async function connectLocal() {
    const config = configFromEnv({ WORLDAPI_LOCAL_DIR: folder });
    const built = buildServer(config, new Set(LOCAL), undefined, undefined, { local: true });
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await built.server.connect(serverSide);
    const client = new Client({ name: "test", version: "1.0.0" });
    await client.connect(clientSide);
    return { client, tools: built.tools };
  }

  it("tells the agent to open a world while none is open", async () => {
    const { client } = await connectLocal();
    const result = await client.callTool({ name: "get_server_status", arguments: {} });
    expect(result.isError).toBe(true);
    expect(text(result)).toContain(NO_WORLD);
  });

  it("calls the world opened later, with its own token, and leaves scripts out", async () => {
    const { client, tools } = await connectLocal();
    expect(tools).not.toContain("execute_java");
    api.reply = () => ({ status: 200, body: { name: "Fabric", platform: "fabric", side: "integrated" } });
    announce(folder, 8113, api.url);
    const result = await client.callTool({ name: "get_server_status", arguments: {} });
    expect(result.isError).toBeFalsy();
    expect(api.seen.some((seen) => seen.url.startsWith("/api/v1/server"))).toBe(true);
    expect(api.seen.every((seen) => seen.authorization === "Bearer token-8113")).toBe(true);
  });
});
