import { createHash, randomBytes } from "node:crypto";
import { createWriteStream } from "node:fs";
import { lstat, mkdir, mkdtemp, readdir, realpath, rename, rm, stat, utimes } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, sep } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import yauzl from "yauzl";
import { timedOut, unwrap, type WorldApi, WorldApiError } from "./client.js";
import { type Config, localPath } from "./config.js";
import { size } from "./tools/files.js";

/** What read_file's saveTo asks for: where, and what to do with a zip. */
export interface SaveTo {
  saveTo: string;
  /** Server paths: one file comes as it is, a folder or several as a zip. Empty is the whole server folder. */
  paths: string[];
  pattern?: string | undefined;
  extract?: boolean | undefined;
  overwrite?: boolean | undefined;
}

const STALLED =
  "WorldAPI stopped sending for 30 seconds in the middle of the download, so nothing was saved. The server may be busy: try again, or download less at once.";

/** Whether `path` is `root` or lies under it. */
export function inside(root: string, path: string): boolean {
  const rest = relative(root, path);
  if (rest === "") return true;
  return rest !== ".." && !rest.startsWith(`..${sep}`) && !/^[a-zA-Z]:/.test(rest) && !rest.startsWith(sep);
}

/** The path with every link in its existing part resolved, so a link can't lead out of MCP_FILES_DIR. */
async function real(path: string): Promise<string> {
  const rest: string[] = [];
  let at = path;
  for (;;) {
    try {
      return join(await realpath(at), ...rest);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT" || dirname(at) === at) throw error;
      rest.unshift(basename(at));
      at = dirname(at);
    }
  }
}

/**
 * Where saveTo may write and manage_files' localPath may read. On stdio any path the process can reach, since it
 * runs on the user's own machine, relative ones from MCP_FILES_DIR or the working folder. Over HTTP only inside
 * MCP_FILES_DIR, and with it set nowhere else on stdio either. `field` names the argument in the errors.
 */
export async function localTarget(
  config: Pick<Config, "filesDir" | "http">,
  wanted: string,
  field = "saveTo",
): Promise<string> {
  const dir = config.filesDir;
  if (config.http && !dir)
    throw new Error(
      `${field} is off: over HTTP this MCP server reads and writes local files only inside MCP_FILES_DIR, and that isn't set. Tell the user: MCP_FILES_DIR set to a folder on the MCP server's machine turns it on.`,
    );
  const target = localPath(wanted, dir);
  if (!dir) return target;
  let root: string;
  try {
    root = await realpath(dir);
  } catch {
    throw new Error(`MCP_FILES_DIR (${dir}) doesn't exist: tell the user to create it`);
  }
  const resolved = await real(target);
  if (!inside(root, resolved)) throw new Error(`${field} must be inside MCP_FILES_DIR (${root})`);
  return resolved;
}

/** The file name from Content-Disposition, the UTF-8 form first, cut to a plain name. */
export function fileName(disposition: string | null, fallback: string): string {
  const encoded = disposition?.match(/filename\*\s*=\s*UTF-8''([^;]+)/i)?.[1];
  const plain = disposition?.match(/filename\s*=\s*"?([^";]+)"?/i)?.[1];
  let name: string | undefined;
  try {
    name = encoded ? decodeURIComponent(encoded.trim()) : plain?.trim();
  } catch {
    name = plain?.trim();
  }
  const last = (name ?? "").split(/[/\\]/).pop() ?? "";
  // biome-ignore lint/suspicious/noControlCharactersInRegex: control characters are what it removes.
  const clean = last.replace(/[\x00-\x1f]/g, "");
  return clean && clean !== "." && clean !== ".." ? clean : fallback;
}

const exists = (path: string) =>
  lstat(path).then(
    () => true,
    () => false,
  );

/** Streams a body into a new file, never through memory, and says its size and sha256. */
async function save(body: ReadableStream<Uint8Array>, path: string, signal: AbortSignal) {
  const hash = createHash("sha256");
  let bytes = 0;
  const counting = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      hash.update(chunk);
      bytes += chunk.length;
      done(null, chunk);
    },
  });
  try {
    await pipeline(
      Readable.fromWeb(body as NodeReadableStream<Uint8Array>),
      counting,
      createWriteStream(path, { flags: "wx" }),
      { signal },
    );
  } catch (error) {
    await rm(path, { force: true });
    if (timedOut(error)) throw new WorldApiError(0, "timeout", STALLED);
    throw error;
  }
  return { bytes, sha256: hash.digest("hex") };
}

/**
 * A safe place for one zip entry under `root`: no `..`, no absolute path, and no link or file in the way, so an
 * entry can't land outside the folder (zip slip). Folders on the way are made, and a folder entry gives undefined.
 * An existing file is replaced only with `overwrite`.
 */
export async function place(root: string, name: string, overwrite: boolean): Promise<string | undefined> {
  const parts = name.replace(/\\/g, "/").split("/");
  const folder = parts[parts.length - 1] === "";
  const segments = parts.filter((part) => part !== "");
  if (/^[a-zA-Z]:/.test(name) || /^[/\\]/.test(name) || segments.some((part) => part === "." || part === ".."))
    throw new Error(`The zip holds an entry outside its folder, ${name}: unpacking stopped there`);
  let at = root;
  for (const [index, part] of segments.entries()) {
    at = join(at, part);
    if (!inside(root, at))
      throw new Error(`The zip holds an entry outside its folder, ${name}: unpacking stopped there`);
    const found = await lstat(at).catch(() => undefined);
    if (index === segments.length - 1 && !folder) {
      if (!found) return at;
      if (found.isDirectory()) throw new Error(`${at} is a folder, so the file ${name} can't go there`);
      if (!overwrite) throw new Error(`${at} already exists: overwrite: true replaces it`);
      // A link is removed, not followed: writing through it could land anywhere.
      await rm(at);
      return at;
    }
    if (!found) await mkdir(at);
    else if (!found.isDirectory()) throw new Error(`${at} is a file or a link, so ${name} can't go under it`);
  }
  return undefined;
}

/** Counts a zip's files and their unpacked size, and with `into` unpacks them there. */
async function unzip(zip: string, into?: string, overwrite = false): Promise<{ files: number; bytes: number }> {
  // yauzl reads the central directory, refuses absolute names and .., checks sizes, and handles zip64.
  const archive = await yauzl.openPromise(zip, { strictFileNames: false, validateEntrySizes: true });
  let files = 0;
  let bytes = 0;
  try {
    for await (const entry of archive.eachEntry()) {
      if (!entry.fileName.endsWith("/")) {
        files++;
        bytes += entry.uncompressedSize;
      }
      if (!into) continue;
      const target = await place(into, entry.fileName, overwrite);
      if (!target) continue;
      await pipeline(await archive.openReadStreamPromise(entry), createWriteStream(target, { flags: "wx" }));
      const modified = entry.getLastModDate();
      await utimes(target, modified, modified).catch(() => {});
    }
  } finally {
    archive.close();
  }
  return { files, bytes };
}

const files = (count: number) => `${count} ${count === 1 ? "file" : "files"}`;

/**
 * Downloads from GET /files/download to the agent's machine: one file as it is, a folder or several paths as a zip,
 * unpacked with `extract`. It answers with where it went, the size, the files, and the sha256, never the content.
 */
export async function download(
  api: WorldApi,
  config: Pick<Config, "filesDir" | "http">,
  args: SaveTo,
  signal: AbortSignal,
  token: string | undefined,
): Promise<string> {
  const target = await localTarget(config, args.saveTo);
  const overwrite = args.overwrite ?? false;
  const found = await stat(target).catch(() => undefined);
  // A folder, or a path ending in a slash, takes the file under the name WorldAPI gives it.
  const into = !args.extract && (found?.isDirectory() === true || /[/\\]$/.test(args.saveTo));
  if (args.extract) {
    if (found && !found.isDirectory()) throw new Error(`${target} is a file: extract needs a folder there, or nothing`);
    if (found && !overwrite && (await readdir(target)).length > 0)
      throw new Error(`${target} isn't empty: overwrite: true unpacks into it and replaces files of the same name`);
  } else if (found && !into && !overwrite) throw new Error(`${target} already exists: overwrite: true replaces it`);

  const call = api.GET("/files/download", {
    params: { query: { path: args.paths.length ? args.paths : undefined, name: args.pattern } },
    parseAs: "stream",
    signal,
  });
  const body = await unwrap(call, token);
  const { response } = await call;
  if (!(body instanceof ReadableStream)) throw new Error("WorldAPI sent nothing to save");
  const zip = (response.headers.get("Content-Type") ?? "").includes("zip");
  const only = args.paths.length === 1 ? args.paths[0] : undefined;
  const fallback = zip ? `${only ? basename(only) : "server"}.zip` : basename(only ?? "download");
  const name = fileName(response.headers.get("Content-Disposition"), fallback);
  const expected = response.headers.get("X-SHA256")?.toLowerCase();

  if (!args.extract || !zip) {
    let final: string | undefined;
    if (args.extract) {
      // A single file unpacks where the zip would have put it: under its server path in the folder.
      await mkdir(target, { recursive: true });
      final = await place(target, only ?? name, overwrite);
    } else final = into ? join(target, name) : target;
    if (!final) throw new Error("Nothing to save");
    if (!overwrite && (await exists(final))) {
      await body.cancel();
      throw new Error(`${final} already exists: overwrite: true replaces it`);
    }
    await mkdir(dirname(final), { recursive: true });
    // Written beside the target, then renamed: an interrupted download leaves no half file under the real name.
    const part = `${final}.part-${randomBytes(4).toString("hex")}`;
    const saved = await save(body, part, signal);
    if (expected && expected !== saved.sha256) {
      await rm(part, { force: true });
      throw new Error("The download doesn't match the sha256 WorldAPI sent, so it wasn't saved: try again");
    }
    if (!overwrite && (await exists(final))) {
      await rm(part, { force: true });
      throw new Error(`${final} appeared during the download: overwrite: true replaces it`);
    }
    await rename(part, final);
    const what = zip ? `${size(saved.bytes)} zip, ${files((await unzip(final)).files)}` : size(saved.bytes);
    return `Saved ${final}: ${what}, sha256 ${saved.sha256}`;
  }

  // The zip waits in a private temporary folder, then unpacks file by file.
  const temporary = await mkdtemp(join(tmpdir(), "minecraft-mcp-"));
  try {
    const saved = await save(body, join(temporary, "download.zip"), signal);
    await mkdir(target, { recursive: true });
    const unpacked = await unzip(join(temporary, "download.zip"), target, overwrite);
    return `Unpacked ${files(unpacked.files)}, ${size(unpacked.bytes)}, into ${target}: a ${size(saved.bytes)} zip, sha256 ${saved.sha256}`;
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}
