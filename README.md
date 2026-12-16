<div align="center">

<img src="public/kozar.png" alt="" width="72" />

# Kozar

**Connect your remote MCP servers once and reuse them across AI clients.**

[![Last commit](https://img.shields.io/github/last-commit/razeevascx/kozar?style=for-the-badge&logo=git&logoColor=D9E0EE&labelColor=1E202B&color=8ad7eb)](https://github.com/razeevascx/kozar/commits/main)
![Next.js](https://img.shields.io/badge/Next.js-1E202B?style=for-the-badge&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-1E202B?style=for-the-badge&logo=typescript&logoColor=3178C6)
![Bun](https://img.shields.io/badge/Bun-1E202B?style=for-the-badge&logo=bun&logoColor=FBF0DF)

[Open Kozar](https://kozar.razeev.com) · [Connect a client](#connect-a-client) · [Configure Clerk](#configure-clerk-oauth) · [Verify OAuth](#verify-oauth)

</div>

## Connect a client

1. Sign in to [Kozar](https://kozar.razeev.com) and add a remote HTTPS MCP server under **Connections**. Complete the provider’s own authorization if requested.
2. Add a Streamable HTTP connector named **Kozar MCP** in your AI client. Use `https://kozar.razeev.com/mcp`.
3. Choose OAuth, sign in through Clerk, and review the client ID and redirect destination. Select which servers the client can access and whether it can run tools.
4. Refresh the client’s tools and call `search_tools` with `{}` to list permitted servers. Change access later under **Agents**.

For clients that accept an MCP configuration file, use the following entry.

```json
{
  "mcpServers": {
    "kozar": { "url": "https://kozar.razeev.com/mcp" }
  }
}
```

Clients that support custom headers can also use a generated gateway token. Store it in the client’s secret store and send it as `Authorization: Bearer <token>`. Each token carries its own permissions. Older unscoped keys and Clerk browser sessions cannot authorize MCP requests.

## How it works

The app uses Clerk for user and machine-token authentication, Neon Postgres for personal connection records, and the official MCP SDK for Streamable HTTP. Upstream API keys and OAuth credentials are encrypted before storage. Remote URLs are restricted to public HTTPS endpoints.

Use the [Kozar CLI](kozar-cli/README.md) to call gateway tools or connect directly to local stdio and Streamable HTTP servers.

To run MCP discovery and tool execution in Go while retaining Next.js authentication, see [kozar-mcp](kozar-mcp/README.md). The TypeScript gateway remains the default.

## Setup

Install Bun and use a Clerk development instance and a Neon Postgres database. From the project root, install dependencies and pull development keys from your linked Clerk project. If you are setting up your own instance, link it with `clerk link` first.

```bash
bun install
bunx clerk@latest env pull --file .env.local
```

Keep `.env.local` out of version control. Use separate credentials and databases for development, preview, and production.

| Variable                            | Purpose                                                                          |
| ----------------------------------- | -------------------------------------------------------------------------------- |
| `APP_URL`                           | Site origin, e.g. `http://localhost:3000` for development                        |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Identifies the Clerk instance and determines its issuer                          |
| `CLERK_SECRET_KEY`                  | Matching server-side key for Clerk verification                                  |
| `DATABASE_URL`                      | Neon runtime connection string                                                   |
| `ENCRYPTION_KEY`                    | Stable 32-byte key generated once per environment with `openssl rand -base64 32` |
| `DATABASE_MIGRATION_URL`            | Optional privileged connection for migrations only                               |
| `MCP_ALLOWED_ORIGINS`               | Optional comma-separated list of additional trusted browser origins              |

Follow [database isolation](#database-isolation) to configure the migration and runtime roles. Then start the app.

```bash
bun run db:migrate
bun run dev
```

## Development commands

```bash
bun run dev       # start the local Next.js server
bun run lint      # run ESLint
bunx tsc --noEmit # check types
bun test          # run unit and protocol tests
bun run build     # create a production build
```

Use `bun run check` to run lint, type checking, and tests in parallel with Turborepo. This includes Go vet and tests for the CLI. Use `bun run build:cached` to build both Next.js and the CLI, or `bunx turbo run build --filter=kozar-cli` for the CLI alone. The original commands above still run directly. Local task results live in `.turbo/`.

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

## Configure Clerk OAuth

Follow [Clerk’s Next.js MCP guide](https://clerk.com/docs/nextjs/guides/ai/mcp/build-mcp-server) and [custom consent guide](https://clerk.com/docs/nextjs/guides/configure/auth-strategies/oauth/custom-consent-page). Use the Clerk instance that matches the deployment’s keys.

| Setting                                   | Production value                                                                         |
| ----------------------------------------- | ---------------------------------------------------------------------------------------- |
| MCP resource and exact token audience     | `https://kozar.razeev.com/mcp`                                                           |
| Clerk authorization server                | `https://clerk.kozar.razeev.com`                                                         |
| Protected resource metadata               | [Gateway discovery](https://kozar.razeev.com/.well-known/oauth-protected-resource/mcp)   |
| Authorization server metadata             | [Clerk discovery](https://clerk.kozar.razeev.com/.well-known/oauth-authorization-server) |
| Custom consent page                       | `https://kozar.razeev.com/oauth-consent`                                                 |
| Default and allowed dynamic client scopes | `openid`                                                                                 |

1. Register the exact resource URI in Clerk and enable audience claims and PKCE. For local development, register `http://localhost:3000/mcp` in the development instance. A trailing slash changes the audience.
2. Enable client ID metadata documents for clients such as Claude. Enable dynamic client registration for clients that register at connection time. Register redirect URIs individually and use HTTPS outside loopback development.
3. Set the custom consent path to `/oauth-consent`. Keep `Referrer-Policy: strict-origin-when-cross-origin` on that page so the browser sends an origin when posting consent to Clerk.
4. Enable Clerk API keys if you issue generated gateway tokens.

### Request flow

A missing or invalid credential returns HTTP 401 with a Bearer challenge. The client follows `resource_metadata` to the public document derived from the resource path, then discovers the authorization server from the advertised Clerk issuer. Send the exact `resource` during both authorization and token exchange.

Kozar verifies signed OAuth access tokens through Clerk before checking issuer, expiry, subject and audience. For opaque tokens it uses the configured Clerk instance’s verification endpoint and checks audience, expiry and revocation. The gateway loads the grant for the authenticated user and OAuth client before creating a fresh MCP server and transport for each request. The `openid` scope alone grants no tool access.

Browser requests use the application origin by default. Add trusted browser origins only when needed. Native clients without an Origin header still need credentials. Exclude OAuth query strings and authorization headers from logs.

### Upstream authorization

Register `<APP_URL>/mcp/oauth/callback` with each upstream provider that needs manual registration. Complete authorization in the browser that started it within ten minutes. Reauthorize in **Connections** if the provider requires additional scopes. Keep private networks and cloud metadata endpoints blocked at the deployment network boundary.

## Verify OAuth

Run these checks against the environment selected by `APP_URL` and the Clerk publishable key.

| Command                                       | What it checks                                                                                                                      |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `bun test`                                    | Local discovery, token rejection, Clerk JWT verification, simulated opaque verification, permissions and concurrent stateless calls |
| `bun scripts/smoke-oauth.ts --discovery-only` | Live unauthenticated challenge, resource metadata and Clerk issuer without registering a client                                     |
| `bun scripts/smoke-oauth.ts`                  | Interactive Clerk sign-in, authorization code exchange with PKCE and a read-only `search_tools` call                                |

The interactive test registers a new OAuth client. Open the displayed loopback link on the same machine within five minutes and grant list access. The script keeps credentials in memory. Revoke the test client’s grant under **Agents** afterward.

### Troubleshooting

| Symptom                                | Check                                                                                                                                           |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Clerk returns `origin_invalid`         | Confirm the custom consent URL and inspect the deployed consent page’s referrer policy.                                                         |
| Repeated 401 responses                 | Compare the resource, issuer and token audience exactly. Restart authorization if the token expired or the client sent a browser session token. |
| Sign-in succeeds but no tools appear   | Review the client’s server selection in **Agents**, then refresh its tool list.                                                                 |
| A client can browse but cannot execute | Check whether its grant allows tool execution.                                                                                                  |

## Release Go binaries

Run one command from the repository root with Python 3 installed.

```sh
bun run release cli patch
bun run release mcp minor
bun run release both 1.0.0
```

Each example is independent. Choose `patch` (the default), `minor`, `major`, or a higher explicit version. Append `--dry-run` to preview. The command edits only the selected `VERSION` files. Review and commit those changes with the code you intend to release.

On pushes to `main`, GitHub Actions compares the previous and new versions. Only increases publish a release. The initial version is `0.1.0` for both programs. Tags follow `kozar-cli-v0.1.1` and `kozar-mcp-v0.1.1`. Each release includes Linux and macOS tarballs, Windows ZIPs and SHA-256 checksums for amd64 and arm64. Each executable and checksum list has a detached Sigstore signature. Rerun a failed workflow from GitHub Actions to retry.
