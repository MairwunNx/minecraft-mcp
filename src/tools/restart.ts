import { setTimeout as sleep } from "node:timers/promises";
import { unwrap, type WorldApi, WorldApiError } from "../client.js";
import type { components } from "../generated/worldapi.js";
import type { Extra } from "../tool.js";

type StartupReport = components["schemas"]["StartupReport"];

/** How often a wait asks GET /server, and how long one ask may take. Tests shorten them. */
export const timing = { pollMs: 2000, askMs: 5000 };

/** The most a call waits: clients built on the MCP SDK give up at 60 seconds. */
export const MAX_WAIT_SECONDS = 50;

/**
 * The bootId each WorldAPI had when this process scheduled its restart or stop, by WorldAPI's address. It lives as long
 * as the process, so a later call with action wait picks up where the last one stopped.
 */
const pending = new Map<string, { bootId: string; kind: "restart" | "stop" }>();

export function remember(url: string, bootId: string, kind: "restart" | "stop"): void {
  pending.set(url, { bootId, kind });
}

export function forget(url: string): void {
  pending.delete(url);
}

export function pendingBoot(url: string) {
  return pending.get(url);
}

/** Where a restart stands while the new server isn't up yet. */
type Stage = "countdown" | "stopping" | "down" | "starting";

const STAGE: Record<Stage, string> = {
  countdown: "the countdown runs, the old server is still up",
  stopping: "the old server is stopping",
  down: "WorldAPI doesn't answer: the server is down or still loading its plugins",
  starting: "the new server is starting",
};

/** Answers that mean nobody listens right now, the usual state between two servers. */
const QUIET = new Set(["unreachable", "timeout", "no_world"]);

export interface Wait {
  api: WorldApi;
  token: string | undefined;
  url: string;
  bootId: string;
  kind: "restart" | "stop";
  seconds: number;
  extra: Extra;
}

/**
 * Polls GET /server until another bootId answers with phase running, then reads how it loaded. Stopping and starting
 * often go by between two polls: the usual path is the old server, no answer, then the new one.
 */
export async function waitForBoot(wait: Wait): Promise<string> {
  const { api, token, extra } = wait;
  const started = Date.now();
  const deadline = started + wait.seconds * 1000;
  let stage: Stage = "countdown";
  for (;;) {
    const left = deadline - Date.now();
    const ask = AbortSignal.any([extra.signal, AbortSignal.timeout(Math.max(500, Math.min(timing.askMs, left)))]);
    try {
      const status = await unwrap(api.GET("/server", { signal: ask }), token);
      if (!("bootId" in status)) throw new Error("WorldAPI's GET /server has no bootId");
      if (status.bootId !== wait.bootId) {
        if (status.phase === "running") {
          forget(wait.url);
          return report(api, token, Math.round((Date.now() - started) / 1000));
        }
        stage = "starting";
      } else stage = status.phase === "stopping" ? "stopping" : "countdown";
    } catch (error) {
      extra.signal.throwIfAborted();
      if (!(error instanceof WorldApiError && QUIET.has(error.code))) throw error;
      stage = "down";
    }
    const elapsed = (Date.now() - started) / 1000;
    void extra.progress?.(elapsed, wait.seconds, `${STAGE[stage]}, ${Math.round(elapsed)} s`);
    if (Date.now() + timing.pollMs > deadline) break;
    await sleep(timing.pollMs, undefined, { signal: extra.signal });
  }
  const after =
    wait.kind === "stop"
      ? " After a stop, the server comes back only if Docker's restart policy or a start script starts it."
      : "";
  return `Not back yet after ${wait.seconds} s: ${STAGE[stage]}. Call restart_server with action "wait" to keep waiting: a countdown and the load often take more than one call.${after}`;
}

/** `41.2 s`, or `3 min 5 s`. */
function took(seconds: number): string {
  if (seconds < 60) return `${seconds.toFixed(1)} s`;
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)} min ${whole % 60} s`;
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** One line of the log, cut to what an agent needs to tell what broke. */
const line = (message: string) => (message.length > 200 ? `${message.slice(0, 200)}…` : message);

/** How the server loaded, in a few lines: the time, what didn't enable, and errors and warnings by source. */
export function formatStartup(startup: StartupReport): string {
  const loaded = startup.loadSeconds == null ? "is up" : `loaded in ${took(startup.loadSeconds)}`;
  const lines = [`The server ${loaded} (bootId ${startup.bootId}, phase ${startup.phase}).`];
  if (startup.notEnabled.length) lines.push(`Didn't enable: ${startup.notEnabled.join(", ")}.`);
  if (!startup.errors && !startup.warnings) {
    lines.push("No errors or warnings while it loaded.");
    return lines.join("\n");
  }
  lines.push(`${plural(startup.errors, "error")} and ${plural(startup.warnings, "warning")} while it loaded:`);
  const sources = [...startup.sources].sort((a, b) => b.errors - a.errors || b.warnings - a.warnings);
  for (const source of sources.slice(0, 10)) {
    lines.push(`- ${source.source}: ${plural(source.errors, "error")}, ${plural(source.warnings, "warning")}`);
    const first = source.firstErrors?.[0] ?? source.firstWarnings?.[0];
    if (first) lines.push(`  ${line(first.message)}`);
  }
  if (sources.length > 10) lines.push(`- and ${sources.length - 10} more sources`);
  lines.push(
    startup.logRead
      ? "get_server_status with include startup gives up to 5 lines of each."
      : "The lines themselves need logs:read.",
  );
  return lines.join("\n");
}

async function report(api: WorldApi, token: string | undefined, seconds: number): Promise<string> {
  const back = `Back after ${seconds} s of waiting.`;
  try {
    const startup = await unwrap(api.GET("/server/startup"), token);
    return "bootId" in startup ? `${back}\n${formatStartup(startup)}` : back;
  } catch (error) {
    const why = error instanceof WorldApiError ? `${error.code}: ${error.message}` : (error as Error).message;
    return `${back} The startup report didn't come: ${why}`;
  }
}
