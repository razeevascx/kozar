# Kozar

Kozar is a personal MCP gateway. Connect a remote MCP server once, then point your AI clients at one authenticated `/api/mcp` endpoint to use all of your connected tools.

The app uses Clerk for user and machine-token authentication, Neon Postgres for personal connection records, and the official MCP SDK for Streamable HTTP. Upstream API keys and OAuth credentials are encrypted before storage. Remote URLs are restricted to public HTTPS endpoints.

## Setup

The Clerk CLI project for Kozar is linked to this repository. Pull its local development keys with:

```bash
bunx clerk@latest env pull --file .env.local
```

Copy `.env.example` to `.env.local`, then set `DATABASE_URL`, `ENCRYPTION_KEY`, and `APP_URL`. Generate a 32-byte encryption key with `openssl rand -base64 32`. Create the Neon database schema and start the app:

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

The dashboard is personal to the signed-in Clerk user. Use the gateway URL with a remote MCP client that supports OAuth. Clerk API keys and browser session tokens are rejected. Do not commit `.env.local` or expose upstream credentials in client code or logs.

## MCP OAuth

Register the exact resource `http://localhost:3000/api/mcp` in Clerk and enable audience claims. Set `APP_URL` to the site origin. The publishable key identifies the Clerk issuer. Keep the matching `CLERK_SECRET_KEY` on the server. The public resource document lives at `/.well-known/oauth-protected-resource/api/mcp`. Clients must send the resource during authorization and token exchange.

Run `bun test` for local checks. With the development server running, use `KOZAR_LIVE_OAUTH=1 bun test --env-file=.env.local lib/mcp/sign-in.test.ts --timeout 180000` and open the loopback URL printed by the test. This registers a development OAuth client and requires browser consent. It lists real tools, then uses the same verified token with an isolated echo tool. Clerk receives MCP activity reports.
