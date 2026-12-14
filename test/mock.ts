import { createHash } from "node:crypto";
import { createServer, type Server } from "node:http";
import type { AddressInfo, Socket } from "node:net";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { Config } from "../src/config.js";
import { OWNER_ONLY, PERMISSIONS, type Scope } from "../src/scopes.js";
import { buildServer } from "../src/server.js";

export interface Seen {
  method: string;
  url: string;
  authorization: string | undefined;
  body: unknown;
  /** A body that isn't JSON, such as an upload's bytes, and its Content-Length. */
  raw?: Buffer;
  length?: string | undefined;
  headers?: Record<string, string | string[] | undefined>;
}

/** `raw` sends bytes as they are, with `headers`, instead of JSON. */
export interface Answer {
  status: number;
  body?: unknown;
  raw?: Buffer;
  headers?: Record<string, string>;
  /** Closes the connection without an answer, as a server that just went down. */
  drop?: boolean;
}

/** An answer, or a promise of one for a call WorldAPI takes its time over. */
export type Reply = (seen: Seen) => Answer | Promise<Answer>;

/** The server end of one WebSocket: just enough framing for JSON messages. */
export class MockSocket {
  readonly received: Record<string, unknown>[] = [];
  /** Whether the client's end has gone, such as after a cancelled wait. */
  closed = false;
  onMessage: (message: Record<string, unknown>) => void = () => {};
  private buffer = Buffer.alloc(0);

  constructor(private readonly socket: Socket) {
    socket.on("data", (chunk: Buffer) => this.read(chunk));
    socket.on("error", () => {});
    socket.on("close", () => {
      this.closed = true;
    });
  }

  send(message: unknown): void {
    const payload = Buffer.from(JSON.stringify(message));
    const header =
      payload.length < 126
        ? Buffer.from([0x81, payload.length])
        : Buffer.from([0x81, 126, payload.length >> 8, payload.length & 0xff]);
    this.socket.write(Buffer.concat([header, payload]));
  }

  close(): void {
    this.socket.destroy();
  }

  private read(chunk: Buffer): void {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    while (this.buffer.length >= 2) {
      const opcode = (this.buffer[0] ?? 0) & 0x0f;
      let length = (this.buffer[1] ?? 0) & 0x7f;
      let offset = 2;
      if (length === 126) {
        length = this.buffer.readUInt16BE(2);
        offset = 4;
      }
      // Clients always mask what they send.
      if (this.buffer.length < offset + 4 + length) return;
      const mask = this.buffer.subarray(offset, offset + 4);
      const payload = Buffer.from(this.buffer.subarray(offset + 4, offset + 4 + length));
      for (let i = 0; i < payload.length; i++) payload[i] = (payload[i] ?? 0) ^ (mask[i % 4] ?? 0);
      this.buffer = this.buffer.subarray(offset + 4 + length);
      if (opcode === 8) {
        this.socket.end(Buffer.from([0x88, 0]));
        return;
      }
      if (opcode === 1) {
        const message = JSON.parse(payload.toString()) as Record<string, unknown>;
        this.received.push(message);
        this.onMessage(message);
      }
    }
  }
}

/** A stand-in for WorldAPI that records requests and answers with whatever a test wants. */
export class MockWorldApi {
  readonly seen: Seen[] = [];
  reply: Reply = () => ({ status: 200, body: { ok: true } });
  /** Called for each WebSocket client at /api/v1/ws. */
  onSocket: (socket: MockSocket) => void = (socket) => socket.close();
  readonly sockets: MockSocket[] = [];
  private server: Server | undefined;
  url = "";

  async start(): Promise<this> {
    this.server = createServer((request, response) => {
      const chunks: Buffer[] = [];
      request.on("data", (chunk: Buffer) => {
        chunks.push(chunk);
      });
      request.on("end", async () => {
        const bytes = Buffer.concat(chunks);
        const json = !request.headers["content-type"]?.includes("octet-stream");
        const seen: Seen = {
          method: request.method ?? "",
          url: request.url ?? "",
          authorization: request.headers.authorization,
          body: json && bytes.length ? JSON.parse(bytes.toString()) : undefined,
          ...(json ? {} : { raw: bytes, length: request.headers["content-length"] }),
        };
        // Kept out of toEqual's sight: most tests compare the rest.
        Object.defineProperty(seen, "headers", { value: request.headers, enumerable: false });
        this.seen.push(seen);
        const { status, body, raw, headers, drop } = await this.reply(seen);
        if (drop) {
          request.socket.destroy();
          return;
        }
        if (raw) {
          response.writeHead(status, { "Content-Type": "application/octet-stream", ...headers });
          response.end(raw);
          return;
        }
        response.writeHead(status, { "Content-Type": "application/json" });
        response.end(body === undefined ? undefined : JSON.stringify(body));
      });
    });
    this.server.on("upgrade", (request, socket: Socket) => {
      const accept = createHash("sha1")
        .update(`${request.headers["sec-websocket-key"]}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
        .digest("base64");
      socket.write(
        `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`,
      );
      const mock = new MockSocket(socket);
      this.sockets.push(mock);
      this.onSocket(mock);
    });
    const server = this.server;
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    this.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
    return this;
  }

  async stop(): Promise<void> {
    for (const socket of this.sockets) socket.close();
    await new Promise((resolve) => this.server?.close(resolve));
  }
}

export const TOKEN = "secret-token-0123456789abcdef";

/** WorldAPI's default groups, resolved as its hello lists them. */
export const VIEWER: Scope[] = ["server:read", "players:read", "players:private", "events:read", "chat:read"];
export const ADMIN: Scope[] = PERMISSIONS.filter((scope) => !OWNER_ONLY.includes(scope));
export const OWNER: Scope[] = [...PERMISSIONS];

/**
 * An MCP client connected in memory to a server built for these scopes. The config and the scope set
 * come back too, so a test can change them between calls, as a singleplayer world or a re-read hello does.
 */
export async function connect(url: string, scopes: Scope[], options: Partial<Config> = {}) {
  const config: Config = { url, token: TOKEN, readOnly: false, ...options };
  const granted = new Set(scopes);
  const built = buildServer(config, granted);
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await built.server.connect(serverSide);
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(clientSide);
  return { client, tools: built.tools, config, scopes: granted };
}

export function text(result: unknown): string {
  return ((result as { content: { text: string }[] }).content ?? []).map((part) => part.text).join("");
}
