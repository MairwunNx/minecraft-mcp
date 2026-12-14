import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { configFromEnv } from "../src/config.js";
import type { Scope } from "../src/scopes.js";
import { diagnose } from "../src/setup.js";
import { layers } from "../src/tools/blocks.js";
import { ADMIN, MockWorldApi, OWNER, TOKEN } from "./mock.js";

describe("setup_help says what to fix", () => {
  it("no address and no open world: how to play alone, or point at a server", async () => {
    const folder = mkdtempSync(join(tmpdir(), "worldapi-local-"));
    const result = await diagnose(configFromEnv({ WORLDAPI_LOCAL_DIR: folder, HOME: folder }));
    expect(result.state).toBe("no_world");
    expect(result.steps.join(" ")).toContain("/worldapi mcp");
    expect(result.steps.join(" ")).toContain("modrinth.com/plugin/worldapi");
  });

  it("nothing answers: the server, the port, and where to get WorldAPI", async () => {
    const refused = (async () => {
      throw new TypeError("fetch failed");
    }) as typeof fetch;
    const result = await diagnose(
      configFromEnv({ WORLDAPI_URL: "http://127.0.0.1:1/api/v1", WORLDAPI_TOKEN: "secret-token-123" }),
      refused,
    );
    expect(result.state).toBe("unreachable");
    expect(result.steps.join(" ")).toContain("worldapi-neoforge.jar");
    expect(JSON.stringify(result)).not.toContain("secret-token-123");
  });

  it("something else answers: the base path is probably wrong", async () => {
    const html = (async () => new Response("<html>", { status: 404 })) as typeof fetch;
    const result = await diagnose(configFromEnv({ WORLDAPI_URL: "https://example.com" }), html);
    expect(result.state).toBe("not_worldapi");
    expect(result.steps[0]).toContain("/api/v1");
  });
});

describe("setup_help against a running WorldAPI", () => {
  let api: MockWorldApi;
  let granted: Scope[] = OWNER;
  let server: Record<string, unknown> = {};
  let shell: { status: number; body?: unknown } = { status: 200, body: { enabled: true } };
  beforeAll(async () => {
    api = await new MockWorldApi().start();
    api.onSocket = (socket) => {
      socket.onMessage = (message) => {
        if (message.op === "auth") socket.send({ op: "authenticated", name: "agent", scopes: granted, topics: [] });
      };
      socket.send({ op: "hello", heartbeatSeconds: 20, authenticated: false, scopes: [], topics: [] });
    };
    api.reply = (seen) =>
      seen.url === "/api/v1/server/shell"
        ? shell
        : { status: 200, body: { worldApiVersion: "4.9.0", platform: "paper", side: "dedicated", ...server } };
  });
  afterAll(() => api.stop());
  const run = () => diagnose(configFromEnv({ WORLDAPI_URL: api.url, WORLDAPI_TOKEN: TOKEN }));

  it("an old WorldAPI: the version it needs and where its platform's jar is", async () => {
    server = { worldApiVersion: "4.8.0", platform: "fabric" };
    const result = await run();
    server = {};
    expect(result.state).toBe("outdated");
    expect(result.steps[0]).toContain("older than 4.9.0");
    expect(result.steps[0]).toContain("worldapi-fabric.jar");
    expect(result.steps[0]).toContain("mods/");
  });

  it("a token without host:execute: only owner has it, and the shell needs shell.enabled", async () => {
    granted = ADMIN;
    const result = await run();
    granted = OWNER;
    expect(result.state).toBe("ready");
    expect(result.permissions).not.toContain("host:execute");
    const steps = result.steps.join(" ");
    expect(steps).toContain("host:execute");
    expect(steps).toContain("shell.enabled: true");
    expect(steps).not.toContain(TOKEN);
  });

  it("an owner token with the shell off: how to turn it on", async () => {
    shell = { status: 200, body: { enabled: false } };
    const result = await run();
    shell = { status: 200, body: { enabled: true } };
    expect(result.steps.join(" ")).toContain("/worldapi reload");
    expect(api.seen.find((seen) => seen.url === "/api/v1/server/shell")?.authorization).toBe(`Bearer ${TOKEN}`);
  });

  it("an owner token with the shell on: everything works", async () => {
    expect((await run()).steps).toEqual(["Everything works: WorldAPI answers and the token is accepted."]);
  });
});

describe("an area reads as maps", () => {
  it("air is a dot, and each height is rows of z with x along them", () => {
    const shown = layers({
      world: "world",
      from: { x: 0, y: 64, z: 0 },
      to: { x: 1, y: 65, z: 1 },
      sizeX: 2,
      sizeY: 2,
      sizeZ: 2,
      palette: [
        { state: "minecraft:air", count: 5 },
        { state: "minecraft:stone", count: 3 },
      ],
      blocks: [1, 1, 1, 0, 0, 0, 0, 0],
    }) as { maps: Record<string, string[]>; palette: { symbol: string }[] };
    expect(shown.maps).toEqual({ "y=64": ["##", "#."], "y=65": ["..", ".."] });
    expect(shown.palette.map((entry) => entry.symbol)).toEqual([".", "#"]);
  });
});
