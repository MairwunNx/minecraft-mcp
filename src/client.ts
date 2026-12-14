import createClient, { type Client } from "openapi-fetch";
import { type Config, redact } from "./config.js";
import type { components, paths } from "./generated/worldapi.js";
import { findLocalWorld, loopbackUrl, NO_WORLD } from "./local.js";

export type WorldApi = Client<paths>;

/** What WorldAPI says about a failed call: its code, its message, and for a write, where the text went wrong. */
export type ErrorDetail = components["schemas"]["ErrorDetail"];

/** A failed call, carrying WorldAPI's own error code, such as `player_offline`, and its details. */
export class WorldApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly detail?: ErrorDetail,
  ) {
    super(message);
  }
}

/** No singleplayer world is open: a local config has nowhere to send a call. */
export class NoWorldError extends Error {
  constructor() {
    super(NO_WORLD);
  }
}

/** How long a call may take: a hung server must not hang the tool with it. */
export const CALL_TIMEOUT_MS = 30_000;

/** The timeout's message: the agent passes it on to the user as it is. */
export const TIMEOUT_MESSAGE = silence(CALL_TIMEOUT_MS);

function silence(ms: number): string {
  return `WorldAPI didn't answer within ${Math.round(ms / 1000)} seconds: the server may be busy or frozen.`;
}

/**
 * A header that gives one call longer than timeoutMs of silence, in milliseconds: WorldAPI downloading a jar or
 * unpacking a zip says nothing until it's done. It never leaves this process.
 */
export const WAIT_HEADER = "x-minecraft-mcp-wait";

/** Whether an error is the deadline running out, before the answer or in the middle of its body. */
export const timedOut = (error: unknown) => (error as Error | undefined)?.name === "TimeoutError";

/**
 * Sends a request that fails once WorldAPI goes quiet for timeoutMs, keeping whatever signal it already had. The clock
 * restarts with every chunk of the request and of the answer, so an upload or a download of gigabytes runs as long as
 * bytes keep moving. WAIT_HEADER stretches the silence one call may take.
 */
async function withDeadline(
  fetchImpl: typeof fetch,
  request: Request,
  url: string,
  headers: Headers,
  timeoutMs: number,
): Promise<Response> {
  const quiet = new AbortController();
  const wait = Math.max(timeoutMs, Number(headers.get(WAIT_HEADER)) || 0);
  headers.delete(WAIT_HEADER);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => clearTimeout(timer);
  const arm = () => {
    stop();
    timer = setTimeout(
      () => quiet.abort(new DOMException(wait > timeoutMs ? silence(wait) : TIMEOUT_MESSAGE, "TimeoutError")),
      wait,
    );
    // A body nobody reads to the end must not keep the process alive.
    timer.unref?.();
  };
  arm();
  const signal = AbortSignal.any([request.signal, quiet.signal]);
  // Each chunk sent counts as WorldAPI listening.
  const sent = request.body?.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        arm();
        controller.enqueue(chunk);
      },
    }),
  );
  let response: Response;
  try {
    response = await fetchImpl(
      new Request(url, { method: request.method, headers, body: sent, signal, duplex: "half" } as RequestInit),
    );
  } catch (error) {
    stop();
    throw error;
  }
  if (!response.body) {
    stop();
    return response;
  }
  arm();
  const body = response.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      start(controller) {
        // The body fails too, whatever fetch does with the aborted signal once the headers are in.
        quiet.signal.addEventListener("abort", () => controller.error(quiet.signal.reason), { once: true });
      },
      transform(chunk, controller) {
        arm();
        controller.enqueue(chunk);
      },
      flush: stop,
    }),
  );
  return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
}

/** Where calls go before a local config knows the world; each call swaps it for the open world's address. */
const LOCAL_BASE = "http://worldapi.local/api/v1";

export function createWorldApi(
  config: Config,
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = CALL_TIMEOUT_MS,
): WorldApi {
  if (config.local) {
    const folder = config.local.folder;
    // The world may close, and another open on another port, between two calls.
    const local: typeof fetch = async (input, init) => {
      const world = findLocalWorld(folder);
      if (!world) throw new NoWorldError();
      const request = input instanceof Request ? input : new Request(input, init);
      // Concatenated, not String.replace: a replacement string expands `$'` and `$&`, which could move the host.
      const target = world.url.replace(/\/+$/, "") + request.url.slice(LOCAL_BASE.length);
      if (!request.url.startsWith(LOCAL_BASE) || !loopbackUrl(target)) throw new NoWorldError();
      const headers = new Headers(request.headers);
      // The token from the same file as the address: a second lookup could find another world.
      if (world.token) headers.set("Authorization", `Bearer ${world.token}`);
      return withDeadline(fetchImpl, request, target, headers, timeoutMs);
    };
    return createClient<paths>({ baseUrl: LOCAL_BASE, fetch: local });
  }
  const remote: typeof fetch = (input, init) => {
    const request = input instanceof Request ? input : new Request(input, init);
    return withDeadline(fetchImpl, request, request.url, new Headers(request.headers), timeoutMs);
  };
  return createClient<paths>({
    baseUrl: config.url,
    fetch: remote,
    headers: config.token ? { Authorization: `Bearer ${config.token}` } : {},
  });
}

interface Outcome<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

/**
 * Unwraps an openapi-fetch result: the data on success, a WorldApiError otherwise. A 204
 * comes back as `{ done: true }` so every tool has something to show.
 */
export async function unwrap<T>(call: Promise<Outcome<T>>, token?: string): Promise<T | { done: true }> {
  let outcome: Outcome<T>;
  try {
    outcome = await call;
  } catch (error) {
    if (error instanceof NoWorldError) throw new WorldApiError(0, "no_world", NO_WORLD);
    if (timedOut(error)) {
      const message = (error as Error).message;
      throw new WorldApiError(0, "timeout", message.startsWith("WorldAPI didn't answer") ? message : TIMEOUT_MESSAGE);
    }
    throw new WorldApiError(0, "unreachable", redact(`WorldAPI didn't answer: ${(error as Error).message}`, token));
  }
  const { data, error, response } = outcome;
  if (response.ok) return response.status === 204 || data === undefined ? { done: true } : data;
  const body = error as { error?: Partial<ErrorDetail> } | undefined;
  throw new WorldApiError(
    response.status,
    body?.error?.code ?? `http_${response.status}`,
    redact(body?.error?.message ?? response.statusText, token),
    body?.error?.code && body.error.message !== undefined ? (body.error as ErrorDetail) : undefined,
  );
}
