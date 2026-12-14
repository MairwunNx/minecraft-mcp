import { homedir } from "node:os";
import { resolve } from "node:path";
import { findLocalWorld, localFolder } from "./local.js";

/** Settings from the environment. The token stays in memory and never reaches a log or a tool result. */
export interface Config {
  /** WorldAPI base URL including the base path, such as http://localhost:8110/api/v1. */
  readonly url: string;
  readonly token: string | undefined;
  readOnly: boolean;
  /** The user's own player, from WORLDAPI_PLAYER: tools that take a player default to it. */
  player?: string | undefined;
  /**
   * Without WORLDAPI_URL: the singleplayer world open on this machine, looked up again on every call, since the
   * player may leave it and open another. Undefined while none is open.
   */
  local?: { folder: string } | undefined;
  /** MCP_FILES_DIR as an absolute path: where read_file's saveTo may write on this machine. */
  filesDir?: string | undefined;
  /** Served over HTTP: then saveTo writes only inside filesDir, and is off without it. */
  http?: boolean;
}

/** A path on this machine as the user typed it: `~` is the home folder, a relative one starts at `base`. */
export function localPath(path: string, base: string = process.cwd()): string {
  const home = /^~(?=$|[/\\])/.test(path) ? homedir() + path.slice(1) : path;
  return resolve(base, home);
}

function filesDir(env: NodeJS.ProcessEnv): string | undefined {
  const dir = env.MCP_FILES_DIR?.trim();
  return dir ? localPath(dir) : undefined;
}

/** Where a local config points while no world is open; calls then fail with a hint instead. */
export const NO_WORLD_URL = "http://127.0.0.1:8110/api/v1";

export function configFromEnv(env: NodeJS.ProcessEnv = process.env): Config {
  const url = env.WORLDAPI_URL?.trim();
  if (!url) {
    // A singleplayer world with the WorldAPI mod says where it is in a file of its own.
    const folder = localFolder(env);
    return {
      get url() {
        return findLocalWorld(folder)?.url.replace(/\/+$/, "") ?? NO_WORLD_URL;
      },
      // Only the world's own token: a WORLDAPI_TOKEN left in a shell profile belongs to some server, not to this
      // game, and with no world open whatever listens on the default port isn't WorldAPI's to trust.
      get token() {
        return findLocalWorld(folder)?.token;
      },
      readOnly: ["1", "true", "yes"].includes((env.WORLDAPI_READ_ONLY ?? "").toLowerCase()),
      player: env.WORLDAPI_PLAYER?.trim() || undefined,
      local: { folder },
      filesDir: filesDir(env),
    };
  }
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`WORLDAPI_URL isn't a URL: ${url}`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:")
    throw new Error("WORLDAPI_URL must use http or https");
  return {
    url: url.replace(/\/+$/, ""),
    token: env.WORLDAPI_TOKEN?.trim() || undefined,
    readOnly: ["1", "true", "yes"].includes((env.WORLDAPI_READ_ONLY ?? "").toLowerCase()),
    player: env.WORLDAPI_PLAYER?.trim() || undefined,
    filesDir: filesDir(env),
  };
}

/**
 * The address and the token from one lookup. In singleplayer `url` and `token` are getters that each read the
 * discovery files again, so reading both could pair one world's token with another world's address.
 */
export function connection(config: Pick<Config, "url" | "token" | "local">): {
  url: string;
  token: string | undefined;
} {
  if (!config.local) return { url: config.url, token: config.token };
  const world = findLocalWorld(config.local.folder);
  return world ? { url: world.url.replace(/\/+$/, ""), token: world.token } : { url: NO_WORLD_URL, token: undefined };
}

/** Replaces every occurrence of the token, for anything that might end up in a message. */
export function redact(text: string, token: string | undefined): string {
  return token ? text.split(token).join("[token]") : text;
}
