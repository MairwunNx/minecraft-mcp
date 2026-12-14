import { readFileSync } from "node:fs";
import type { WorldApi } from "./client.js";

/** This package's version, read from package.json so a release changes it in one place. */
export const VERSION: string = (
  JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string }
).version;

/** The oldest WorldAPI whose endpoints match the generated client: host:execute and the file endpoints need 4.9.0. */
export const MIN_WORLDAPI = "4.9.0";

/** Compares two x.y.z versions; anything that isn't one (a dev build) counts as new enough. */
export function olderThan(version: string, minimum: string): boolean {
  const parse = (text: string) => /^(\d+)\.(\d+)\.(\d+)/.exec(text)?.slice(1).map(Number);
  const have = parse(version);
  const need = parse(minimum);
  if (!have || !need) return false;
  for (let i = 0; i < 3; i++) {
    if (have[i] !== need[i]) return (have[i] ?? 0) < (need[i] ?? 0);
  }
  return false;
}

/** What WorldAPI said about itself at the start. */
export interface Found {
  version?: string;
  /** `paper`, `fabric`, or `neoforge`; WorldAPI before 4.2.0 runs on Paper only and doesn't say. */
  platform?: string;
  /** `dedicated` or `integrated`, the server under a singleplayer world. */
  side?: string;
}

/**
 * Asks WorldAPI for its version and where it runs, and warns when it's older than this server expects. It never
 * stops the start: most tools still work, and the warning says which side to update.
 */
export async function checkWorldApi(api: WorldApi, log: (line: string) => void): Promise<Found> {
  try {
    const { data } = await api.GET("/server");
    const version = data?.worldApiVersion;
    if (version && olderThan(version, MIN_WORLDAPI))
      log(
        `WorldAPI ${version} is older than ${MIN_WORLDAPI}, which this server expects. Update WorldAPI on the server, or some tools will fail`,
      );
    return { version, platform: data?.platform ?? (data ? "paper" : undefined), side: data?.side };
  } catch {
    return {};
  }
}
