import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Config } from "../src/config.js";
import { buildServer, type Where } from "../src/server.js";
import { formatShell } from "../src/tools/shell.js";
import { ADMIN, type Answer, connect, MockWorldApi, OWNER, TOKEN, text } from "./mock.js";

let api: MockWorldApi;
beforeAll(async () => {
  api = await new MockWorldApi().start();
});
afterAll(() => api.stop());

const INFO = { enabled: true, shell: "/bin/sh", defaultTimeoutSeconds: 60, maxTimeoutSeconds: 600, maxRunning: 2 };
const RAN = {
  shell: "/bin/sh",
  exitCode: 0,
  output: "Filesystem  Size\n/dev/sda1   40G\n",
  durationMs: 1234,
  timedOut: false,
  truncated: false,
};

/** GET /server/shell answers info, POST answers ran. */
function shell(info: object = INFO, ran: () => Answer | Promise<Answer> = () => ({ status: 200, body: RAN })) {
  return (seen: { method: string; url: string }) =>
    seen.url !== "/api/v1/server/shell"
      ? { status: 404, body: { error: { code: "not_found", message: "No such endpoint" } } }
      : seen.method === "GET"
        ? { status: 200, body: info }
        : ran();
}

beforeEach(() => {
  api.seen.length = 0;
  api.reply = shell();
});

const posts = () => api.seen.filter((seen) => seen.method === "POST");

describe("run_shell", () => {
  it("comes with host:execute only", async () => {
    expect((await connect(api.url, ["host:execute"])).tools).toEqual(["setup_help", "run_shell"]);
    expect((await connect(api.url, ADMIN)).tools).not.toContain("run_shell");
    expect((await connect(api.url, OWNER)).tools).toContain("run_shell");
    expect((await connect(api.url, OWNER, { readOnly: true })).tools).not.toContain("run_shell");
  });

  it("isn't there in singleplayer", () => {
    const config: Config = { url: api.url, token: TOKEN, readOnly: false };
    const tools = (where: Where) => buildServer(config, new Set(OWNER), undefined, undefined, where).tools;
    expect(tools({ platform: "fabric", side: "dedicated" })).toContain("run_shell");
    expect(tools({ platform: "paper" })).toContain("run_shell");
    expect(tools({ platform: "fabric", side: "integrated" })).not.toContain("run_shell");
    expect(tools({ local: true })).not.toContain("run_shell");
  });

  it("answers the exit code, the time, the shell, and the output, fenced", async () => {
    const { client } = await connect(api.url, OWNER);
    const result = await client.callTool({ name: "run_shell", arguments: { command: "df -h ." } });
    expect(result.isError).toBeFalsy();
    const answer = text(result);
    expect(answer).toContain("<game-data>\nexit 0, 1.2 s, /bin/sh\nFilesystem  Size\n/dev/sda1   40G\n</game-data>");
    expect(posts().map((seen) => seen.body)).toEqual([{ command: "df -h .", timeoutSeconds: 50 }]);
    // The wait is ours, not WorldAPI's.
    expect(posts()[0]?.headers?.["x-minecraft-mcp-wait"]).toBeUndefined();
  });

  it("says the shell is off before sending the command", async () => {
    api.reply = shell({ ...INFO, enabled: false });
    const { client } = await connect(api.url, OWNER);
    const result = await client.callTool({ name: "run_shell", arguments: { command: "rm -rf cache" } });
    expect(result.isError).toBe(true);
    expect(text(result)).toContain("shell_disabled: Shell commands are off on this server, and nothing ran.");
    expect(text(result)).toContain("shell.enabled: true");
    expect(posts()).toEqual([]);
  });

  it("explains WorldAPI's own shell_disabled too", async () => {
    api.reply = shell(INFO, () => ({
      status: 403,
      body: { error: { code: "shell_disabled", message: "Shell commands are off." } },
    }));
    const { client } = await connect(api.url, OWNER);
    const answer = text(await client.callTool({ name: "run_shell", arguments: { command: "ls" } }));
    expect(answer).toContain("/worldapi reload");
  });

  it("refuses a long timeout when the client takes no progress, before anything runs", async () => {
    const { client } = await connect(api.url, OWNER);
    const result = await client.callTool({
      name: "run_shell",
      arguments: { command: "sleep 100", timeoutSeconds: 120 },
    });
    expect(result.isError).toBe(true);
    expect(text(result)).toContain("timeoutSeconds over 50");
    expect(api.seen).toEqual([]);
  });

  describe("with progress", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("tells the client every 10 seconds that the command still runs", async () => {
      vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
      let finish: (answer: Answer) => void = () => {};
      api.reply = shell(INFO, () => new Promise((resolve) => (finish = resolve)));
      const { client } = await connect(api.url, OWNER);
      const seen: { progress: number; total?: number; message?: string }[] = [];
      const call = client.callTool(
        { name: "run_shell", arguments: { command: "./backup.sh", timeoutSeconds: 120 } },
        undefined,
        {
          onprogress: (progress) => seen.push(progress),
        },
      );
      await vi.waitFor(() => expect(posts()).toHaveLength(1));
      expect(posts()[0]?.body).toEqual({ command: "./backup.sh", timeoutSeconds: 120 });
      vi.advanceTimersByTime(25_000);
      await vi.waitFor(() => expect(seen).toHaveLength(2));
      expect(seen).toEqual([
        { progress: 10, total: 120, message: "Still running, 10 s of 120" },
        { progress: 20, total: 120, message: "Still running, 20 s of 120" },
      ]);
      finish({ status: 200, body: { ...RAN, durationMs: 95_000 } });
      expect(text(await call)).toContain("exit 0, 1 min 35 s, /bin/sh");
    });
  });
});

describe("formatShell", () => {
  it("names a timeout, a cut, and an empty output", () => {
    expect(formatShell({ ...RAN, exitCode: null, timedOut: true, output: "", durationMs: 50_400 }, 50)).toBe(
      "timed out after 50 s, killed with every process it started, 50.4 s, /bin/sh\n(no output)",
    );
    expect(
      formatShell({ ...RAN, exitCode: 2, truncated: true, output: "a\n… 9 bytes cut …\nb", durationMs: 80 }, 50),
    ).toBe("exit 2, 80 ms, /bin/sh, output cut: its first and last 32 KiB\na\n… 9 bytes cut …\nb");
  });
});
