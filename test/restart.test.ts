import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { formatStartup, timing } from "../src/tools/restart.js";
import { ADMIN, type Answer, connect, MockWorldApi, text, VIEWER } from "./mock.js";

let api: MockWorldApi;
beforeAll(async () => {
  api = await new MockWorldApi().start();
  timing.pollMs = 20;
  timing.askMs = 200;
});
afterAll(() => api.stop());

const OLD = "boot-old";
const NEW = "boot-new";
const status = (bootId: string, phase: string): Answer => ({ status: 200, body: { bootId, phase } });
const DOWN: Answer = { status: 0, drop: true };

const STARTUP = {
  bootId: NEW,
  phase: "running" as const,
  startedAt: "2026-12-15T10:00:00Z",
  readyAt: "2026-12-15T10:00:41Z",
  loadSeconds: 41.2,
  notEnabled: ["BrokenPlugin"],
  errors: 2,
  warnings: 1,
  sources: [
    { source: "Essentials", errors: 0, warnings: 1, firstWarnings: [{ at: "10:00:20", message: "Old config" }] },
    {
      source: "BrokenPlugin",
      errors: 2,
      warnings: 0,
      firstErrors: [{ at: "10:00:10", message: "Could not load plugin.yml" }],
    },
  ],
  logRead: true,
};

/** GET /server answers the steps in order, the last one from then on. */
function serve(steps: Answer[]) {
  let at = 0;
  api.reply = (seen) => {
    if (seen.method === "POST")
      return { status: 200, body: { scheduled: true, secondsLeft: 0, kind: "restart", bootId: OLD } };
    if (seen.url === "/api/v1/server/startup") return { status: 200, body: STARTUP };
    if (seen.url === "/api/v1/server/restart") return { status: 200, body: { scheduled: false, cancelled: true } };
    const step = steps[Math.min(at, steps.length - 1)] as Answer;
    at++;
    return step;
  };
}

const gets = () => api.seen.filter((seen) => seen.url === "/api/v1/server").length;

beforeEach(() => {
  api.seen.length = 0;
});

describe("restart_server with wait", () => {
  it("waits through no answer for another bootId running, then reports the load", async () => {
    serve([status(OLD, "running"), DOWN, DOWN, status(NEW, "running")]);
    const { client } = await connect(api.url, ADMIN);
    const result = await client.callTool({ name: "restart_server", arguments: { countdownSeconds: 0, wait: 5 } });
    expect(result.isError).toBeFalsy();
    const answer = text(result);
    expect(answer).toContain("<game-data>");
    expect(answer).toContain("The server loaded in 41.2 s (bootId boot-new, phase running).");
    expect(answer).toContain("Didn't enable: BrokenPlugin.");
    expect(answer).toContain("2 errors and 1 warning while it loaded:");
    // The source with errors comes first.
    expect(answer.indexOf("BrokenPlugin: 2 errors")).toBeLessThan(answer.indexOf("Essentials: 0 errors"));
    expect(answer).toContain("  Could not load plugin.yml");
    expect(gets()).toBe(4);
  });

  it("goes through stopping and starting too", async () => {
    serve([status(OLD, "stopping"), DOWN, status(NEW, "starting"), status(NEW, "running")]);
    const { client } = await connect(api.url, ADMIN);
    const progress: string[] = [];
    const result = await client.callTool(
      { name: "restart_server", arguments: { countdownSeconds: 0, wait: 5 } },
      undefined,
      { onprogress: (update) => void progress.push(update.message ?? "") },
    );
    expect(text(result)).toContain("Back after");
    expect(progress.map((message) => message.split(",")[0])).toEqual([
      "the old server is stopping",
      "WorldAPI doesn't answer: the server is down or still loading its plugins",
      "the new server is starting",
    ]);
  });

  it("answers the stage when time runs out, and action wait picks it up", async () => {
    serve([status(OLD, "running"), DOWN]);
    const { client } = await connect(api.url, ADMIN);
    const first = text(await client.callTool({ name: "restart_server", arguments: { wait: 1 } }));
    expect(first).toContain("Not back yet after 1 s: WorldAPI doesn't answer");
    expect(first).toContain('action "wait"');
    expect(api.seen.filter((seen) => seen.method === "POST")).toHaveLength(1);

    serve([DOWN, status(NEW, "starting"), status(NEW, "running")]);
    const second = await client.callTool({ name: "restart_server", arguments: { action: "wait", wait: 5 } });
    expect(text(second)).toContain("The server loaded in 41.2 s");
    // Waiting schedules nothing.
    expect(api.seen.filter((seen) => seen.method === "POST")).toHaveLength(1);
    // Once back, there's nothing left to wait for.
    const third = await client.callTool({ name: "restart_server", arguments: { action: "wait" } });
    expect(third.isError).toBe(true);
    expect(text(third)).toContain("Nothing to wait for");
  });

  it("forgets the restart it called off", async () => {
    serve([status(OLD, "running")]);
    const { client } = await connect(api.url, ADMIN);
    await client.callTool({ name: "restart_server", arguments: {} });
    await client.callTool({ name: "restart_server", arguments: { action: "cancel" } });
    const result = await client.callTool({ name: "restart_server", arguments: { action: "wait" } });
    expect(text(result)).toContain("Nothing to wait for");
    expect(gets()).toBe(0);
  });

  it("answers at once without wait, as before", async () => {
    serve([status(OLD, "running")]);
    const { client } = await connect(api.url, ADMIN);
    const result = await client.callTool({ name: "restart_server", arguments: { message: "updates" } });
    expect(text(result)).toContain('"bootId":"boot-old"');
    expect(gets()).toBe(0);
  });

  it("schedules nothing when the token can't read the server", async () => {
    serve([status(OLD, "running")]);
    const { client } = await connect(api.url, ["server:control"]);
    const result = await client.callTool({ name: "restart_server", arguments: { wait: 10 } });
    expect(result.isError).toBe(true);
    expect(text(result)).toContain("wait needs server:read");
    expect(api.seen).toEqual([]);
  });

  it("stops at a real error", async () => {
    serve([
      status(OLD, "running"),
      { status: 403, body: { error: { code: "invalid_token", message: "Unknown token" } } },
    ]);
    const { client } = await connect(api.url, ADMIN);
    const result = await client.callTool({ name: "restart_server", arguments: { wait: 5 } });
    expect(result.isError).toBe(true);
    expect(text(result)).toContain("invalid_token: Unknown token");
  });
});

describe("get_server_status with include startup", () => {
  it("adds the startup report", async () => {
    serve([status(NEW, "running")]);
    const { client } = await connect(api.url, VIEWER);
    const result = await client.callTool({ name: "get_server_status", arguments: { include: ["startup"] } });
    expect(api.seen.map((seen) => seen.url)).toEqual(["/api/v1/server", "/api/v1/server/startup"]);
    expect(text(result)).toContain('"startup":{"bootId":"boot-new"');
  });
});

describe("formatStartup", () => {
  it("says a clean load in one line more", () => {
    const clean = { ...STARTUP, notEnabled: [], errors: 0, warnings: 0, sources: [], loadSeconds: 125 };
    expect(formatStartup(clean)).toBe(
      "The server loaded in 2 min 5 s (bootId boot-new, phase running).\nNo errors or warnings while it loaded.",
    );
  });

  it("points at logs:read when the lines are hidden", () => {
    expect(formatStartup({ ...STARTUP, logRead: false })).toContain("The lines themselves need logs:read.");
  });
});
