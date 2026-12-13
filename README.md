# Kozar

Kozar is a personal MCP gateway. Connect a remote MCP server once, then point your AI clients at one authenticated `/mcp` endpoint to use all of your connected tools.

The app uses Clerk for user and machine-token authentication, Neon Postgres for personal connection records, and the official MCP SDK for Streamable HTTP. Upstream API keys and OAuth credentials are encrypted before storage. Remote URLs are restricted to public HTTPS endpoints.

## Setup

The Clerk CLI project for Kozar is linked to this repository. Pull its local development keys with:

```bash
bunx clerk@latest env pull --file .env.local
```

In `.env.local`, set `DATABASE_URL`, `ENCRYPTION_KEY`, and `APP_URL`. Generate a 32-byte encryption key with `openssl rand -base64 32`. Create the Neon database schema and start the app:

```bash
bun run db:migrate
bun run dev
```

## Development commands

```bash
bun run dev       # start the local Next.js server
bun run lint      # run ESLint
bun test          # run unit and protocol tests
bun run build     # create a production build
```

The dashboard is personal to the signed-in Clerk user. Use the gateway URL with an OAuth client or generate a token on Gateway and send it as `Authorization: Bearer <token>`. Enable API keys in Clerk for token support. Older unscoped keys and browser session tokens are rejected. Do not commit `.env.local` or expose upstream credentials in client code or logs.

## Database isolation

Run `bun run db:migrate` with a PostgreSQL 16+ table owner that can create roles. The migration uses `DATABASE_MIGRATION_URL` when present, with `DATABASE_URL` as a bootstrap fallback. For local development keep `DATABASE_MIGRATION_URL` in the ignored `.env.migration.local` file with owner-only file permissions. Supply that variable only to the migration job in deployment.

The migration creates the non-login role `kozar_runtime` and enables and forces row-level security on connections, OAuth state and agent records. Provision an unprivileged application login with no table ownership, administrative privileges or `BYPASSRLS`. Grant it permission to switch roles using the following SQL, substituting the actual login name if needed.

```sql
GRANT kozar_runtime TO kozar_web WITH INHERIT FALSE, SET TRUE;
```

Set the app’s `DATABASE_URL` to that login. Keep database credentials server-side. Every app query uses `database(userId)` with a verified Clerk identity. The Neon transaction switches to `kozar_runtime` and sets `kozar.user_id` locally. Missing identity denies row access. This protects against omitted ownership filters. The trusted server is responsible for setting the correct identity and must never accept arbitrary SQL or a caller-supplied user ID.

Run `bun --conditions=react-server scripts/smoke-db.ts` with the application login to check row isolation, including queries that deliberately omit ownership filters.

## Progressive tool discovery

Refresh your MCP client’s tool list after updating Kozar. The gateway advertises discovery tools without contacting upstream servers.

1. Call `search_tools` with no arguments to list permitted server slugs. Pass `query` to search names and descriptions or `server` to browse one slug. Use the returned `nextOffset` as `offset` for the next page of 20 results.
2. Pass a result’s exact prefixed `name` to `get_tool_schema` to inspect the input schema.
3. Call `call_tool` with that `name` and an `arguments` object. Only clients with execution permission can use this operation.

Search without a server filter queries every permitted server when a keyword is supplied. Unreachable servers appear in `failedConnections`. Clients with previously cached prefixed tool names can continue calling them subject to the same permission checks.

## MCP OAuth

Kozar only connects to remote HTTPS servers. Before signing in to an upstream server, review the provider and select the permissions needed for your tools. A server may ask for more permissions later. Review those requests in Connections before reauthorizing. A fresh sign-in must finish in the browser that started it within ten minutes.

Browser requests to the gateway use the application origin by default. Set `MCP_ALLOWED_ORIGINS` to a comma-separated list of additional trusted origins, such as `https://client.example`, only if a browser client needs access. Native clients without an Origin header still need valid gateway credentials. Keep private networks and cloud metadata endpoints blocked at the deployment network boundary. Exclude OAuth query strings from reverse proxy and application logs.

Clerk manages client registration, exact redirect URI checks, OAuth token audiences and final consent. Register redirect URIs individually, use HTTPS outside loopback development and review your Clerk client registration policy. See the [MCP security guidance](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices).

Set the custom OAuth consent URL in Clerk to `<APP_URL>/oauth-consent` so users choose server access and tool execution permissions during sign-in. Use the [Clerk consent configuration guide](https://clerk.com/docs/react/guides/configure/auth-strategies/oauth/custom-consent-page). Permissions apply to all sessions for the same user and OAuth client ID as soon as they are saved. Clients without a grant have no tool access. Choose or change permissions in Agents, then refresh the client’s tool list.

New gateway tokens require explicit permissions. Existing scoped Kozar tokens retain full access. Revoke and replace a token to narrow access.

Register the exact resource `http://localhost:3000/mcp` in Clerk and enable audience claims. Set `APP_URL` to the site origin. The publishable key identifies the Clerk issuer. Keep the matching `CLERK_SECRET_KEY` on the server. The public resource document lives at `/.well-known/oauth-protected-resource/mcp`. Clients must send the resource during authorization and token exchange.

The dashboard manages connections and access tokens under `/mcp/connections` and `/mcp/tokens`. For upstream OAuth, register `<APP_URL>/mcp/oauth/callback` as the redirect URL with each provider that requires manual registration.

Run `bun --conditions=react-server scripts/smoke-db.ts` against a development database to check ownership, credential encryption, connection history and OAuth state handling.
