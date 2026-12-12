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

The dashboard is personal to the signed-in Clerk user. Use the gateway URL and a generated Clerk API key from the dashboard in an MCP client. Do not commit `.env.local` or expose upstream credentials in client code or logs.
