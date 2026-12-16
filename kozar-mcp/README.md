# kozar-mcp

This Go module runs Kozar's private MCP execution service. Clients continue to use the public Next.js `/mcp` URL. The private endpoint accepts only signed requests from Kozar.

Next.js verifies Clerk OAuth access tokens and gateway keys, checks the resource and origin, and loads allowed connections under the owner's database role. It handles connection setup, OAuth refresh, and activity writes. Go needs neither database access nor Clerk keys. It uses the official MCP Go SDK for stateless Streamable HTTP, tool discovery, schema inspection, and execution.

## Local development

Use Go 1.27 or later. From the repository root, run the following in one shell. The generated secret lasts for this development session. Keep the existing Next.js environment configuration.

```sh
export KOZAR_MCP_SECRET="$(openssl rand -hex 32)"
export KOZAR_MCP_URL=http://127.0.0.1:8080/mcp
(cd kozar-mcp && go build -o kozar-mcp .)
./kozar-mcp/kozar-mcp &
worker=$!
trap 'kill "$worker" 2>/dev/null || true' EXIT
bun run dev
```

Stop the Go process with `kill "$worker"` after stopping Next.js. Unset `KOZAR_MCP_URL` and restart Next.js to return to the TypeScript gateway. There is no automatic failover on transport errors because retrying could duplicate tool actions.

## Deployment

- Configure the same dedicated random `KOZAR_MCP_SECRET` on both servers. Use at least 32 bytes. Set `KOZAR_MCP_URL` only on Next.js.
- Go listens on `127.0.0.1:8080` by default. Set `LISTEN_ADDR` for another private listener. Use HTTPS through a private TLS terminator between hosts. Avoid logging request bodies or signatures. Each request can contain authorized upstream API keys or OAuth access tokens. Clerk bearer credentials, refresh tokens and OAuth client secrets stay in Next.js.
- Keep clocks synchronized. The HMAC covers the timestamp, nonce, route, and exact body. Requests expire after 30 seconds. Replay tracking and the discovery cache are process-local. Use a single replica or enforce nonce uniqueness across replicas at the private ingress.
- Next.js keeps the public metadata routes and the MCP client URL unchanged. This service needs no new database tables. The private endpoint accepts POST only and is not a public MCP connector.
- Search uses up to six concurrent upstream connections per request, with pages of 20 results. Discovery and schema lookups share a 30-second cache keyed by user and connection credentials. Tool execution always lists tools on a fresh session. A 401 during initialization or listing can trigger a single refresh through Next.js. A tool call that has already been attempted is never automatically replayed.

## Verification

Run from the repository root. The smoke check starts a temporary Go listener on loopback using a generated key, a simulated Clerk API key response, and fixture connections. It does not require a database or a live upstream account.

```sh
(cd kozar-mcp && go test -race ./... && go vet ./... && go build -o kozar-mcp .)
bun scripts/smoke-go.ts
bun run check
```
