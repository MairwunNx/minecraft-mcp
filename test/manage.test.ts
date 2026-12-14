import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createWorldApi, unwrap, WAIT_HEADER } from "../src/client.js";
import { formatDone, formatUploaded, label, misfit } from "../src/tools/files.js";
import { connect, MockWorldApi, type Seen, text } from "./mock.js";

let api: MockWorldApi;
let dir: string;
beforeAll(async () => {
  api = await new MockWorldApi().start();
});
afterAll(() => api.stop());
beforeEach(async () => {
  api.seen.length = 0;
  api.reply = () => ({ status: 200, body: { ok: true } });
  dir = await mkdtemp(join(tmpdir(), "mcp-manage-"));
  return () => rm(dir, { recursive: true, force: true });
});

const SHA = "b".repeat(64);
const RESTART = { how: "restart", reason: "A plugin's jar loads at start." };

const done = (op: "move" | "copy" | "delete" | "mkdir", path: string, more: Record<string, unknown> = {}) => ({
  op,
  path,
  files: 1,
  folders: 0,
  bytes: 10,
  note:
    op === "mkdir" ? "Made the folder." : op === "delete" ? "Deleted; its text is in WorldAPI's backups." : "Moved.",
  ...more,
});

const uploaded = (path: string, more: Record<string, unknown> = {}) => ({
  path,
  sha256: SHA,
  size: 2_200_000,
  created: true,
  text: false,
  note: "Saved.",
  apply: RESTART,
  ...more,
});

/** Answers each operations call with every step done, and uploads and downloads as saved. */
function worldApi(seen: Seen) {
  if (seen.url.startsWith("/api/v1/files/operations")) {
    const steps = (
      seen.body as { operations: { op: "move" | "copy" | "delete" | "mkdir"; path: string; to?: string }[] }
    ).operations;
    return { status: 200, body: { ran: steps.map((step) => done(step.op, step.path, { to: step.to })) } };
  }
  if (seen.url.startsWith("/api/v1/files/fetch"))
    return {
      status: 200,
      body: uploaded((seen.body as { path: string }).path, { source: { url: "https://cdn.example/x.jar" } }),
    };
  return { status: 200, body: uploaded(new URL(seen.url, "http://x").searchParams.get("path") ?? "") };
}

const call = async (operations: unknown[], options = {}) => {
  const { client } = await connect(api.url, ["files:write"], options);
  return client.callTool({ name: "manage_files", arguments: { operations } });
};

describe("manage_files", () => {
  it("sends steps up to an upload as one /files/operations call, and the upload on its own in its place", async () => {
    api.reply = worldApi;
    const result = await call([
      { op: "mkdir", path: "plugins/old" },
      { op: "move", path: "plugins/Old.jar", to: "plugins/old/Old.jar" },
      { op: "upload", path: "plugins/New.jar", from: { url: "https://cdn.example/x.jar", sha256: SHA } },
      { op: "delete", path: "plugins/Old/config.yml" },
      { op: "upload", path: "plugins/Other.jar", from: { url: "https://cdn.example/y.jar" }, overwrite: true },
    ]);
    expect(result.isError).toBeFalsy();
    expect(api.seen.map((seen) => [seen.url, seen.body])).toEqual([
      [
        "/api/v1/files/operations",
        {
          operations: [
            { op: "mkdir", path: "plugins/old" },
            { op: "move", path: "plugins/Old.jar", to: "plugins/old/Old.jar" },
          ],
        },
      ],
      ["/api/v1/files/fetch", { url: "https://cdn.example/x.jar", sha256: SHA, path: "plugins/New.jar" }],
      ["/api/v1/files/operations", { operations: [{ op: "delete", path: "plugins/Old/config.yml" }] }],
      ["/api/v1/files/fetch", { url: "https://cdn.example/y.jar", path: "plugins/Other.jar", overwrite: true }],
    ]);
    // The wait for a download never reaches WorldAPI.
    expect(api.seen[1]?.headers?.[WAIT_HEADER]).toBeUndefined();
    const answer = text(result);
    expect(answer).toContain(
      "mkdir plugins/old: Made the folder.\nmove plugins/Old.jar → plugins/old/Old.jar: Moved.\n",
    );
    expect(answer).toContain(`upload plugins/New.jar ← https://cdn.example/x.jar: 2.1 MB, sha256 ${SHA}. Saved.\n`);
    // Two jars, one restart.
    expect(answer.match(/Apply: restart the server/g)).toHaveLength(1);
    expect(answer).toContain("<game-data>");
  });

  it("stops where a step in a batch failed and names what didn't run, uploads included", async () => {
    api.reply = (seen) => ({
      status: 200,
      body: {
        ran: [done("mkdir", "a")],
        failed: {
          op: "delete",
          path: "plugins",
          status: 409,
          error: { code: "in_use", message: "plugins can't be deleted: the server loads its plugins from it" },
        },
        notRun: [],
        seen: seen.url,
      },
    });
    const result = await call([
      { op: "mkdir", path: "a" },
      { op: "delete", path: "plugins", recursive: true },
      { op: "mkdir", path: "b" },
      { op: "upload", path: "c.jar", from: { url: "https://cdn.example/c.jar" } },
    ]);
    expect(result.isError).toBeFalsy();
    expect(api.seen).toHaveLength(1);
    const answer = text(result);
    expect(answer).toContain(
      "mkdir a: Made the folder.\nFailed: delete plugins: in_use: plugins can't be deleted: the server loads its plugins from it\nNot run: mkdir b; upload c.jar ← https://cdn.example/c.jar",
    );
  });

  it("fails as a whole when the first step fails, and goes on reporting when a later call fails", async () => {
    api.reply = () => ({ status: 409, body: { error: { code: "file_exists", message: "b exists" } } });
    const first = await call([{ op: "move", path: "a", to: "b" }]);
    expect(first.isError).toBe(true);
    expect(text(first)).toMatch(/file_exists: b exists[\s\S]*Ask the user/);

    api.seen.length = 0;
    api.reply = (seen) =>
      seen.url.startsWith("/api/v1/files/fetch")
        ? { status: 400, body: { error: { code: "address_refused", message: "127.0.0.1 is this machine" } } }
        : worldApi(seen);
    const later = await call([
      { op: "mkdir", path: "plugins/x" },
      { op: "upload", path: "plugins/x/a.jar", from: { url: "http://127.0.0.1/a.jar" } },
      { op: "delete", path: "plugins/y.jar" },
    ]);
    expect(later.isError).toBeFalsy();
    expect(text(later)).toContain(
      "Failed: upload plugins/x/a.jar ← http://127.0.0.1/a.jar: address_refused: 127.0.0.1 is this machine\nNot run: delete plugins/y.jar",
    );
    expect(api.seen).toHaveLength(2);
  });

  it("shows where an uploaded config doesn't parse", async () => {
    await writeFile(join(dir, "config.yml"), "a: [\n");
    api.reply = () => ({
      status: 400,
      body: {
        error: {
          code: "invalid_syntax",
          message: "config.yml doesn't parse as YAML",
          syntax: { line: 1, column: 4, context: "1\ta: [\n" },
        },
      },
    });
    const result = await call([
      { op: "upload", path: "plugins/X/config.yml", from: { localPath: join(dir, "config.yml") } },
    ]);
    expect(result.isError).toBe(true);
    expect(text(result)).toContain("invalid_syntax: config.yml doesn't parse as YAML\n1\ta: [\n \t   ^");
  });

  it("streams a local file to /files/upload with its sha256 and size", async () => {
    api.reply = worldApi;
    const bytes = Buffer.alloc(300_000, 7);
    const local = join(dir, "pack.zip");
    await writeFile(local, bytes);
    const result = await call([
      { op: "upload", path: "world/datapacks/pack", from: { localPath: local }, extract: true },
    ]);
    expect(result.isError).toBeFalsy();
    const [seen] = api.seen;
    const sha = createHash("sha256").update(bytes).digest("hex");
    expect(seen?.method).toBe("PUT");
    expect(seen?.url).toBe(`/api/v1/files/upload?path=world%2Fdatapacks%2Fpack&extract=true&sha256=${sha}`);
    expect(seen?.raw?.equals(bytes)).toBe(true);
    expect(seen?.length).toBe("300000");
    expect(text(result)).toContain(`upload world/datapacks/pack ← ${local}: 2.1 MB, sha256 ${SHA}. Saved.`);
  });

  it("reads local files only inside MCP_FILES_DIR over HTTP, and refuses a folder", async () => {
    await writeFile(join(dir, "a.jar"), "x");
    const off = await call([{ op: "upload", path: "a.jar", from: { localPath: join(dir, "a.jar") } }], { http: {} });
    expect(text(off)).toMatch(/localPath is off: over HTTP/);
    const root = join(dir, "root");
    await mkdir(join(root, "pack"), { recursive: true });
    const outside = await call([{ op: "upload", path: "a.jar", from: { localPath: join(dir, "a.jar") } }], {
      http: {},
      filesDir: root,
    });
    expect(text(outside)).toMatch(/localPath must be inside MCP_FILES_DIR/);
    const folder = await call([{ op: "upload", path: "p", from: { localPath: "pack" } }], { filesDir: root });
    expect(text(folder)).toMatch(/is a folder: zip it/);
    expect(api.seen).toHaveLength(0);
  });

  it("checks every step before running any", async () => {
    const result = await call([
      { op: "mkdir", path: "a" },
      { op: "move", path: "b" },
    ]);
    expect(text(result)).toContain("\nerror: operations[1]: move needs to\n");
    expect(api.seen).toHaveLength(0);
    expect(misfit({ op: "delete", path: "a", to: "b" })).toBe("delete takes no to");
    expect(misfit({ op: "mkdir", path: "a", recursive: true })).toBe("mkdir takes no recursive");
    expect(misfit({ op: "upload", path: "a", from: {} })).toBe("upload's from takes one of url or localPath");
    expect(misfit({ op: "upload", path: "a", from: { url: "https://x", localPath: "y" } })).toMatch(/one of/);
    expect(misfit({ op: "upload", path: "a", from: { localPath: "y", sha256: SHA } })).toMatch(/sha256 goes with url/);
    expect(misfit({ op: "copy", path: "a", to: "b", overwrite: true })).toBeUndefined();
  });
});

describe("manage_files' lines", () => {
  it("name steps the way a shell user reads them", () => {
    expect(label({ op: "move", path: "a", to: "b" })).toBe("move a → b");
    expect(label({ op: "delete", path: "a", to: null })).toBe("delete a");
    expect(label({ op: "upload", path: "a.jar", from: { localPath: "/tmp/a.jar" } })).toBe("upload a.jar ← /tmp/a.jar");
  });

  it("give a folder's files and size, and an unpacked zip's", () => {
    expect(
      formatDone({
        ...done("copy", "world", { to: "backup/world", note: "Copied." }),
        files: 1204,
        folders: 12,
        bytes: 2_254_857_830,
      }),
    ).toBe("copy world → backup/world: Copied. 1 204 files, 2.1 GB.");
    const zip = uploaded("world/datapacks/pack", {
      note: "Unpacked 12 files.",
      size: 40_000,
      extracted: { files: 12, folders: 3, bytes: 120_000, replaced: [], paths: [] },
    });
    expect(formatUploaded(zip as never, "/tmp/pack.zip")).toBe(
      `upload world/datapacks/pack ← /tmp/pack.zip: 117 KB from a 39 KB zip, sha256 ${SHA}. Unpacked 12 files.`,
    );
  });

  it("show a text file's diff and warnings", () => {
    const config = uploaded("plugins/X/config.yml", {
      text: true,
      diff: "@@ -1 +1 @@\n-a: 1\n+a: 2\n",
      warnings: ["Odd"],
    });
    expect(
      formatUploaded(config as never, "c.yml")
        .split("\n")
        .slice(1),
    ).toEqual(["@@ -1 +1 @@", "-a: 1", "+a: 2", "Warning: Odd"]);
  });
});

describe("calls with a body", () => {
  it("keep waiting while the body is still being sent, and take a longer wait from WAIT_HEADER", async () => {
    api.reply = () => ({
      status: 200,
      body: { path: "a", sha256: SHA, size: 4, created: true, text: false, note: "Saved." },
    });
    const client = createWorldApi({ url: api.url, token: undefined, readOnly: false }, fetch, 150);
    let sent = 0;
    // Five chunks 100 ms apart: 500 ms in all, never 150 ms of silence.
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        if (sent++ === 5) controller.close();
        else controller.enqueue(new Uint8Array([sent]));
      },
    });
    const call = client.PUT("/files/upload", {
      params: { query: { path: "a" } },
      body: body as unknown as string,
      bodySerializer: (stream: unknown) => stream as string,
      headers: { "Content-Type": "application/octet-stream", [WAIT_HEADER]: "1000" },
      duplex: "half",
    } as never);
    await expect(unwrap(call)).resolves.toMatchObject({ path: "a" });
    expect(api.seen[0]?.raw).toEqual(Buffer.from([1, 2, 3, 4, 5]));
    expect(api.seen[0]?.headers?.[WAIT_HEADER]).toBeUndefined();
  });
});
