import { createHmac, randomBytes } from "node:crypto";
import { gatewayIdentity } from "./identity";
import { z } from "zod";
import {
  permittedServers,
  type TokenPermissions,
} from "../auth/token-permissions";
import type { Connection } from "../connections/types";
import { isLoopback } from "../security/origins";

const maxMessage = 1024 * 1024;
const event = z.union([
  z.object({
    id: z.string(),
    event: z.enum(["discovery", "call"]),
    count: z.number().int().nonnegative(),
    status: z.enum(["connected", "error", "authorization_required"]),
  }),
  z.object({
    id: z.string(),
    log: z.object({
      tool: z.string().max(128),
      argumentCount: z.number().int().nonnegative(),
      sentAt: z.string(),
      finishedAt: z.string(),
      durationMs: z.number().int().nonnegative(),
      response: z
        .object({
          count: z.number().int().nonnegative(),
          types: z.array(z.string()),
          structured: z.boolean(),
        })
        .optional(),
      outcome: z.enum(["success", "tool_error", "failed"]),
    }),
  }),
]);
const reply = z.object({
  status: z.number().int().min(200).max(599),
  body: z.string(),
  events: z.array(event).nullable(),
});
type Event = z.infer<typeof event>;

async function readMessage(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > maxMessage) {
      void reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

// Never forward the credential object, OAuth client secrets or refresh tokens.
export function executionConnection(c: Connection) {
  const identity = { id: c.id, name: c.name, slug: c.slug, url: c.url };
  if (c.credentialUnavailable) return { ...identity, unavailable: true };
  if (c.authType === "none") return identity;
  if (c.authType === "api_key" && c.credential?.apiKey) {
    const prefix = (c.credential.headerPrefix ?? "Bearer").trim();
    return {
      ...identity,
      header: c.credential.headerName || "Authorization",
      value: prefix ? prefix + " " + c.credential.apiKey : c.credential.apiKey,
    };
  }
  const tokens = z
    .object({ access_token: z.string().min(1) })
    .safeParse(c.credential?.oauth?.tokens);
  if (c.authType === "oauth" && tokens.success) {
    return {
      ...identity,
      header: "Authorization",
      value: "Bearer " + tokens.data.access_token,
    };
  }
  return { ...identity, unavailable: true };
}

export function signExecution(body: string, secret: string) {
  const stamp =
    Math.floor(Date.now() / 1000) + "." + randomBytes(16).toString("hex");
  const mac = createHmac("sha256", secret)
    .update("POST /mcp\n" + stamp + "\n")
    .update(body)
    .digest("hex");
  return stamp + "." + mac;
}

async function saveEvents(user: string, events: Event[]) {
  if (!events.length) return;
  const { recordToolCall, updateConnectionHealth } =
    await import("../connections/store");
  for (const item of events) {
    try {
      if ("log" in item) await recordToolCall(user, item.id, item.log);
      else {
        const errors = {
          connected: null,
          authorization_required:
            "Authorization required. Reconnect this server.",
          error:
            "Unable to reach this MCP server. Check its URL and credentials, then try again.",
        };
        await updateConnectionHealth(
          user,
          item.id,
          {
            status: item.status,
            toolCount: item.count,
            lastError: errors[item.status],
          },
          item.event,
        );
      }
    } catch {
      console.warn("Could not record MCP activity.");
    }
  }
}

const messageInfo = z.object({
  method: z.string(),
  params: z
    .object({
      clientInfo: z
        .object({ name: z.string(), version: z.string() })
        .optional(),
      name: z.string().optional(),
      arguments: z.record(z.string(), z.unknown()).optional(),
    })
    .optional(),
});

type MessageInfo = z.infer<typeof messageInfo>;
export function selectConnections(
  info: MessageInfo,
  permissions: TokenPermissions,
  connections: Connection[],
) {
  const allowed = permittedServers(connections, permissions);
  const name = info.params?.name;
  const args = info.params?.arguments;
  if (name === "search_tools") {
    const server = typeof args?.server === "string" ? args.server.trim() : "";
    return server ? allowed.filter((c) => c.slug === server) : allowed;
  }
  if (name !== "get_tool_schema" && !permissions.runTools) return [];
  const target =
    name === "get_tool_schema" || name === "call_tool" ? args?.name : name;
  return typeof target === "string"
    ? allowed.filter((c) => target.startsWith(c.slug + "_"))
    : [];
}

// The Go service signals authorization_required only before a tool is invoked.
// Next.js retains the refresh token and persists rotations using its existing SDK provider.
async function refreshRejected(events: Event[], connections: Connection[]) {
  if (events.some((item) => "log" in item)) return false;
  const rejected = new Set(
    events.flatMap((item) =>
      "status" in item && item.status === "authorization_required"
        ? [item.id]
        : [],
    ),
  );
  let refreshed = false;
  for (const [index, c] of connections.entries()) {
    if (!rejected.has(c.id) || c.authType !== "oauth") continue;
    try {
      const { withUpstreamClient, listUpstreamTools } =
        await import("./client");
      const { getConnection } = await import("../connections/store");
      await withUpstreamClient(c, listUpstreamTools);
      const current = await getConnection(c.userId, c.id);
      if (current && current.url === c.url && current.authType === c.authType) {
        connections[index] = current;
        refreshed = true;
      }
    } catch {
      // Keep the original per-connection failure if reauthorization is needed.
    }
  }
  return refreshed;
}

async function loadConnections(user: string) {
  const { listConnections } = await import("../connections/store");
  return listConnections(user);
}

export async function executeInGo(
  request: Request,
  user: string,
  permissions: TokenPermissions | null,
  endpoint: string,
  secret: string,
  load = loadConnections,
) {
  const url = new URL(endpoint);
  if (
    secret.length < 32 ||
    url.username ||
    url.password ||
    url.href !== url.origin + "/mcp" ||
    !(
      url.protocol === "https:" ||
      (url.protocol === "http:" && isLoopback(url.hostname))
    )
  )
    throw new Error("Invalid private MCP configuration");
  const raw = await readMessage(request);
  if (raw === null) return { response: new Response(null, { status: 413 }) };
  let message: unknown;
  try {
    message = JSON.parse(raw);
  } catch {
    return { response: new Response(null, { status: 400 }) };
  }
  const parsed = messageInfo.safeParse(message);
  const info = parsed.data;
  const connections =
    permissions && info?.method === "tools/call"
      ? selectConnections(info, permissions, await load(user))
      : [];
  const client =
    info?.method === "initialize" ? info.params?.clientInfo : undefined;
  const signal = AbortSignal.any([
    request.signal,
    AbortSignal.timeout(110_000),
  ]);
  const namesOnly =
    info?.params?.name === "search_tools" &&
    !info.params.arguments?.server &&
    !info.params.arguments?.query;
  const send = async () => {
    const body = JSON.stringify({
      user,
      identity: gatewayIdentity(),
      approved: !!permissions,
      run: permissions?.runTools ?? false,
      connections: namesOnly
        ? connections.map(({ name, slug }) => ({ name, slug }))
        : connections.map(executionConnection),
      message,
      version: request.headers.get("mcp-protocol-version") ?? "",
      accept: request.headers.get("accept") ?? "",
      contentType: request.headers.get("content-type") ?? "",
    });
    const res = await fetch(url, {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      signal,
      headers: {
        "Content-Type": "application/json",
        "X-Kozar-Signature": signExecution(body, secret),
      },
      body,
    });
    if (!res.ok) throw new Error("Private MCP service unavailable");
    return reply.parse(await res.json());
  };
  let result = await send();
  if (await refreshRejected(result.events ?? [], connections)) {
    const previous = result.events ?? [];
    result = await send();
    const updated = new Set(result.events?.map((item) => item.id));
    result.events = [
      ...previous.filter((item) => !updated.has(item.id)),
      ...(result.events ?? []),
    ];
  }
  const events = (result.events ?? []).filter((item) =>
    connections.some((c) => c.id === item.id),
  );
  const response = new Response(result.body || null, {
    status: result.status,
    headers: { "Content-Type": "application/json" },
  });
  return { response, client, record: () => saveEvents(user, events) };
}
