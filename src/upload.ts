import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { unwrap, WAIT_HEADER, type WorldApi } from "./client.js";
import type { Config } from "./config.js";
import { localTarget } from "./download.js";
import type { components } from "./generated/worldapi.js";

export type Uploaded = components["schemas"]["FileUploaded"];

/** WorldAPI downloads for up to 5 minutes and unpacks up to 1 GiB before it answers, so these calls wait 6. */
export const UPLOAD_WAIT_MS = 6 * 60_000;

/** A file on the agent's machine, checked and hashed before anything goes to WorldAPI. */
export interface LocalFile {
  path: string;
  size: number;
  sha256: string;
}

/**
 * Finds manage_files' localPath under the same rules as read_file's saveTo (see localTarget) and reads its sha256,
 * which WorldAPI then checks: a file that changes in the meantime is thrown away there, not installed.
 */
export async function localFile(
  config: Pick<Config, "filesDir" | "http">,
  wanted: string,
  signal: AbortSignal,
): Promise<LocalFile> {
  const path = await localTarget(config, wanted, "localPath");
  const found = await stat(path).catch(() => undefined);
  if (!found) throw new Error(`${path} doesn't exist on this machine`);
  if (found.isDirectory()) throw new Error(`${path} is a folder: zip it and upload the zip with extract: true`);
  if (!found.isFile()) throw new Error(`${path} isn't a regular file`);
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path, { signal })) hash.update(chunk as Buffer);
  return { path, size: found.size, sha256: hash.digest("hex") };
}

/** Where an upload goes and how: the server path, and whether it replaces a file or unpacks a zip. */
export interface Target {
  path: string;
  overwrite?: boolean | undefined;
  extract?: boolean | undefined;
}

/** Streams a local file to PUT /files/upload, never through memory. */
export async function uploadFile(
  api: WorldApi,
  file: LocalFile,
  target: Target,
  signal: AbortSignal,
  token: string | undefined,
): Promise<Uploaded> {
  const { path, overwrite, extract } = target;
  const body = Readable.toWeb(createReadStream(file.path, { signal })) as ReadableStream<Uint8Array>;
  const call = api.PUT("/files/upload", {
    params: { query: { path, overwrite, extract, sha256: file.sha256 } },
    // The bytes go as they are: no JSON.
    body: body as unknown as string,
    bodySerializer: (stream: unknown) => stream as string,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(file.size),
      [WAIT_HEADER]: String(UPLOAD_WAIT_MS),
    },
    signal,
    duplex: "half",
  } as Parameters<WorldApi["PUT"]>[1]);
  const uploaded = (await unwrap(call, token)) as Uploaded | { done: true };
  if ("done" in uploaded) throw new Error("WorldAPI answered the upload with nothing");
  return uploaded;
}

/** POST /files/fetch: WorldAPI downloads the address itself, such as a plugin's jar from Modrinth. */
export async function fetchFile(
  api: WorldApi,
  source: { url: string; sha256?: string | undefined },
  target: Target,
  signal: AbortSignal,
  token: string | undefined,
): Promise<Uploaded> {
  const call = api.POST("/files/fetch", {
    body: { url: source.url, sha256: source.sha256, ...target },
    headers: { [WAIT_HEADER]: String(UPLOAD_WAIT_MS) },
    signal,
  });
  const fetched = await unwrap(call, token);
  if ("done" in fetched) throw new Error("WorldAPI answered the download with nothing");
  return fetched;
}
