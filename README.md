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

## MCP OAuth

Register the exact resource `http://localhost:3000/mcp` in Clerk and enable audience claims. Set `APP_URL` to the site origin. The publishable key identifies the Clerk issuer. Keep the matching `CLERK_SECRET_KEY` on the server. The public resource document lives at `/.well-known/oauth-protected-resource/mcp`. Clients must send the resource during authorization and token exchange.

The dashboard manages connections and access tokens under `/mcp/connections` and `/mcp/tokens`. For upstream OAuth, register `<APP_URL>/mcp/oauth/callback` as the redirect URL with each provider that requires manual registration.

Run `bun --conditions=react-server scripts/smoke-db.ts` against a development database to check ownership, credential encryption, connection history and OAuth state handling.
