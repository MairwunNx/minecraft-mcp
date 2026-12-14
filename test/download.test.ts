import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rm, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { crc32 } from "node:zlib";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createWorldApi } from "../src/client.js";
import { fileName, localTarget, place } from "../src/download.js";
import { connect, MockWorldApi, text } from "./mock.js";

let api: MockWorldApi;
let dir: string;
beforeAll(async () => {
  api = await new MockWorldApi().start();
});
afterAll(() => api.stop());
beforeEach(async () => {
  api.seen.length = 0;
  api.reply = () => ({ status: 200, body: { ok: true } });
  dir = await mkdtemp(join(tmpdir(), "mcp-download-"));
  return () => rm(dir, { recursive: true, force: true });
});

const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

/** A zip of stored entries, as small as a test needs: names ending in / are folders. */
function zipOf(entries: [string, string][]): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  // 2026-12-01 10:00:00 in DOS form.
  const time = (10 << 11) | 0;
  const date = ((2026 - 1980) << 9) | (12 << 5) | 1;
  for (const [name, content] of entries) {
    const data = Buffer.from(content);
    const nameBytes = Buffer.from(name);
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    locals.push(local, nameBytes, data);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

const JAR = Buffer.from([0x50, 0x4b, 3, 4, 0, 0, 0xff, 0x00, 1, 2, 3]);
const fileReply = (bytes: Buffer, name = "server.jar", digest = sha(bytes)) => ({
  status: 200,
  raw: bytes,
  headers: {
    // The plain name in ASCII, as WorldAPI sends it, and the real one in UTF-8.
    "Content-Disposition": `attachment; filename="${name.replace(/[^ -~]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(name)}`,
    "X-SHA256": digest,
  },
});
const zipReply = (zip: Buffer) => ({
  status: 200,
  raw: zip,
  headers: { "Content-Type": "application/zip", "Content-Disposition": 'attachment; filename="plugins.zip"' },
});

const call = async (args: Record<string, unknown>, options = {}) => {
  const { client } = await connect(api.url, ["files:read"], options);
  const result = await client.callTool({ name: "read_file", arguments: args });
  return { result, out: text(result) };
};

describe("read_file on a binary file", () => {
  it("answers in one line with the size and saveTo instead of an error", async () => {
    api.reply = () => ({
      status: 400,
      body: {
        error: {
          code: "binary_file",
          message:
            "plugins/x.jar is binary (1258291 bytes), so it doesn't read as lines; download it with GET /files/download",
        },
      },
    });
    const { result, out } = await call({ path: "plugins/x.jar" });
    expect(result.isError).toBeFalsy();
    expect(out).toContain("plugins/x.jar: binary, 1.2 MB, no lines to read. read_file with saveTo downloads it");
  });
});

describe("read_file with saveTo", () => {
  it("saves one file byte for byte and answers with the path, size, and sha256 only", async () => {
    api.reply = () => fileReply(JAR);
    const target = join(dir, "server.jar");
    const { result, out } = await call({ path: "server.jar", saveTo: target });
    expect(result.isError).toBeFalsy();
    expect(api.seen.map((seen) => seen.url)).toEqual(["/api/v1/files/download?path=server.jar"]);
    expect(await readFile(target)).toEqual(JAR);
    expect(out).toContain(`Saved ${target}: 11 B, sha256 ${sha(JAR)}`);
  });

  it("takes WorldAPI's file name inside a folder, and a relative path from MCP_FILES_DIR", async () => {
    api.reply = () => fileReply(JAR, "сервер.jar");
    await call({ path: "server.jar", saveTo: dir });
    expect(await readFile(join(dir, "сервер.jar"))).toEqual(JAR);
    await call({ path: "server.jar", saveTo: "sub/copy.jar" }, { filesDir: dir });
    expect(await readFile(join(dir, "sub", "copy.jar"))).toEqual(JAR);
  });

  it("replaces an existing file only with overwrite", async () => {
    api.reply = () => fileReply(JAR);
    const target = join(dir, "server.jar");
    await writeFile(target, "old");
    const refused = await call({ path: "server.jar", saveTo: target });
    expect(refused.result.isError).toBe(true);
    expect(refused.out).toContain("overwrite: true");
    expect(api.seen).toHaveLength(0);
    expect(await readFile(target, "utf8")).toBe("old");
    await call({ path: "server.jar", saveTo: target, overwrite: true });
    expect(await readFile(target)).toEqual(JAR);
  });

  it("keeps nothing when the bytes don't match WorldAPI's sha256", async () => {
    api.reply = () => fileReply(JAR, "server.jar", "0".repeat(64));
    const target = join(dir, "server.jar");
    const { result } = await call({ path: "server.jar", saveTo: target });
    expect(result.isError).toBe(true);
    expect(existsSync(target)).toBe(false);
    expect(await readdir(dir)).toEqual([]);
  });

  it("saves a folder or several paths as a zip and counts its files", async () => {
    const zip = zipOf([
      ["plugins/", ""],
      ["plugins/A/config.yml", "a: 1"],
      ["plugins/B/config.yml", "b: 2"],
    ]);
    api.reply = () => zipReply(zip);
    const target = join(dir, "configs.zip");
    const { out } = await call({ path: "plugins/A", paths: ["plugins/B"], pattern: "*.yml", saveTo: target });
    expect(api.seen[0]?.url).toBe("/api/v1/files/download?path=plugins%2FA&path=plugins%2FB&name=*.yml");
    expect(await readFile(target)).toEqual(zip);
    expect(out).toContain(`Saved ${target}: ${zip.length} B zip, 2 files, sha256 ${sha(zip)}`);
  });

  it("downloads the whole server folder for .", async () => {
    api.reply = () => zipReply(zipOf([["server.properties", "pvp=true"]]));
    await call({ path: ".", saveTo: join(dir, "all.zip") });
    expect(api.seen[0]?.url).toBe("/api/v1/files/download");
  });

  it("unpacks with extract, keeping paths and modification times", async () => {
    api.reply = () =>
      zipReply(
        zipOf([
          ["plugins/A/config.yml", "a: 1"],
          ["plugins/B/", ""],
        ]),
      );
    const target = join(dir, "out");
    const { result, out } = await call({ path: "plugins", saveTo: target, extract: true });
    expect(result.isError).toBeFalsy();
    expect(await readFile(join(target, "plugins/A/config.yml"), "utf8")).toBe("a: 1");
    expect((await stat(join(target, "plugins/B"))).isDirectory()).toBe(true);
    expect((await stat(join(target, "plugins/A/config.yml"))).mtime.getFullYear()).toBe(2026);
    expect(out).toContain(`Unpacked 1 file, 4 B, into ${target}`);
  });

  it("refuses to unpack into a folder with files in it unless overwrite", async () => {
    api.reply = () => zipReply(zipOf([["a.txt", "new"]]));
    await writeFile(join(dir, "a.txt"), "old");
    const refused = await call({ path: "plugins", saveTo: dir, extract: true });
    expect(refused.result.isError).toBe(true);
    expect(api.seen).toHaveLength(0);
    await call({ path: "plugins", saveTo: dir, extract: true, overwrite: true });
    expect(await readFile(join(dir, "a.txt"), "utf8")).toBe("new");
  });

  it("never unpacks an entry outside its folder (zip slip)", async () => {
    const target = join(dir, "out");
    for (const name of ["../evil.txt", "a/../../evil.txt", "/tmp/evil.txt", "..\\evil.txt"]) {
      api.reply = () => zipReply(zipOf([[name, "pwned"]]));
      const { result } = await call({ path: "plugins", saveTo: target, extract: true, overwrite: true });
      expect(result.isError, name).toBe(true);
    }
    expect(existsSync(join(dir, "evil.txt"))).toBe(false);
  });

  it("doesn't write through a link inside the folder", async () => {
    const outside = await mkdtemp(join(tmpdir(), "mcp-outside-"));
    try {
      await mkdir(join(dir, "plugins"));
      await symlink(outside, join(dir, "plugins", "A"));
      await expect(place(dir, "plugins/A/config.yml", true)).rejects.toThrow(/file or a link/);
      await symlink(join(outside, "x"), join(dir, "link.txt"));
      // With overwrite the link goes, and the file takes its place: nothing lands outside.
      expect(await place(dir, "link.txt", true)).toBe(join(dir, "link.txt"));
      expect(existsSync(join(dir, "link.txt"))).toBe(false);
      expect(existsSync(join(outside, "x"))).toBe(false);
    } finally {
      await rm(outside, { recursive: true, force: true });
    }
  });

  it("explains 413 too_large", async () => {
    api.reply = () => ({
      status: 413,
      body: { error: { code: "too_large", message: "world is 3.1 GiB, over the 2 GiB limit" } },
    });
    const { result, out } = await call({ path: "world", saveTo: join(dir, "world.zip") });
    expect(result.isError).toBe(true);
    expect(out).toContain("world is 3.1 GiB");
    expect(out).toContain("narrow it");
    expect(existsSync(join(dir, "world.zip"))).toBe(false);
  });

  it("refuses reading options with saveTo, and saveTo's options without it", async () => {
    const both = await call({ path: "a.log", saveTo: join(dir, "a.log"), tail: 10 });
    expect(both.out).toContain("tail read lines");
    const alone = await call({ path: "a.log", extract: true });
    expect(alone.out).toContain("extract go with saveTo");
    expect(api.seen).toHaveLength(0);
  });
});

describe("where saveTo may write", () => {
  it("is off over HTTP without MCP_FILES_DIR", async () => {
    await expect(localTarget({ http: true }, join(dir, "a"))).rejects.toThrow(/MCP_FILES_DIR/);
    const { out } = await call({ path: "a", saveTo: join(dir, "a") }, { http: true });
    expect(out).toContain("saveTo is off");
    expect(api.seen).toHaveLength(0);
  });

  it("stays inside MCP_FILES_DIR, links included", async () => {
    const root = join(dir, "root");
    await mkdir(root);
    await symlink(tmpdir(), join(root, "out"));
    const config = { http: true, filesDir: root };
    await expect(localTarget(config, "a/b.zip")).resolves.toMatch(/root[/\\]a[/\\]b\.zip$/);
    await expect(localTarget(config, join(dir, "elsewhere"))).rejects.toThrow(/inside MCP_FILES_DIR/);
    await expect(localTarget(config, "../elsewhere")).rejects.toThrow(/inside MCP_FILES_DIR/);
    await expect(localTarget(config, "out/escaped.zip")).rejects.toThrow(/inside MCP_FILES_DIR/);
    // On stdio without it, any path goes.
    await expect(localTarget({}, join(dir, "elsewhere"))).resolves.toBe(join(dir, "elsewhere"));
  });

  it("reads the file name from Content-Disposition safely", () => {
    expect(fileName("attachment; filename=\"a.jar\"; filename*=UTF-8''%D0%BC%D0%B8%D1%80.zip", "x")).toBe("мир.zip");
    expect(fileName('attachment; filename="../../etc/passwd"', "x")).toBe("passwd");
    expect(fileName('attachment; filename=".."', "x")).toBe("x");
    expect(fileName(null, "x.zip")).toBe("x.zip");
  });
});

describe("the deadline", () => {
  const slow =
    (gaps: number[]): typeof fetch =>
    async () =>
      new Response(
        new ReadableStream({
          async start(controller) {
            for (const gap of gaps) {
              await new Promise((resolve) => setTimeout(resolve, gap));
              controller.enqueue(new TextEncoder().encode("x"));
            }
            controller.close();
          },
        }),
      );

  it("lets a long answer run while bytes keep coming", async () => {
    const worldApi = createWorldApi(
      { url: "http://127.0.0.1:1/api/v1", token: "t", readOnly: false },
      slow([40, 40, 40, 40]),
      100,
    );
    const { data } = await worldApi.GET("/files/download", { parseAs: "text" });
    expect(data).toBe("xxxx");
  });

  it("stops an answer that goes quiet", async () => {
    const worldApi = createWorldApi(
      { url: "http://127.0.0.1:1/api/v1", token: "t", readOnly: false },
      slow([10, 300]),
      100,
    );
    await expect(worldApi.GET("/files/download", { parseAs: "text" })).rejects.toMatchObject({ name: "TimeoutError" });
  });
});
