# Repository Guidelines

## Project Purpose

Kozar is an MCP (Model Context Protocol) gateway. Connecting an MCP server to multiple AI applications currently requires configuring that server separately in every MCP client. Kozar aims to let users configure their server connections once and reuse them across clients.

Users sign in to Kozar, connect their upstream MCP servers, and then connect their AI applications or MCP clients to Kozar's gateway. Kozar saves each user's server connections and acts as an MCP client to upstream servers while exposing an MCP server endpoint to downstream clients.

## MVP Scope & Stack

- Let users add, remove, and test MCP server connections, then access all connected tools through one gateway URL.
- Support remote MCP servers only for now; local stdio servers are outside the MVP.
- Support both API keys and OAuth for upstream MCP server authentication.
- Support OAuth and generated gateway tokens for downstream AI clients, using Clerk for authentication.
- Use Neon Postgres to persist saved connections and application data.
- Keep connections personal to each user for now; shared team connections are outside the MVP.

## Gateway Behavior

- Expose all tools from connected servers by default. Per-tool enable/disable controls are deferred until after the MVP.
- Prefix tool names with a unique server identifier to avoid collisions, for example `github_search` and `notion_search`.
- Isolate upstream connection failures so healthy servers remain usable. Clearly identify the failed connection to the user.

## Authentication & Connection Management

- Use Clerk for user authentication and session management.
- Associate saved MCP server connections with the authenticated user. Enforce ownership checks when reading, changing, or using a connection.
- Keep upstream credentials and tokens on the server. Never expose them to downstream clients, browser code, or logs.
- Treat signing in to Kozar and authorizing access to an upstream MCP server as separate steps; upstream servers may require their own authentication.
- Design connection management around configuring a server once and reusing that connection through the gateway.

## Code Design

- Follow the Single Responsibility Principle: each module, component, and function should have one focused responsibility and one reason to change.
- Keep authentication, connection storage, MCP forwarding, and UI rendering in separate modules. Route handlers should coordinate these responsibilities through focused services.
- Extract logic when it serves a distinct responsibility; avoid abstractions that merely split cohesive code into smaller files.
- Organize folders by feature and responsibility, following the repository's existing conventions. Keep feature-specific components, hooks, and helpers close to the feature; place code shared across features in clearly named shared modules.
- When the same logic is needed in multiple places, extract one reusable function and import it wherever needed instead of copying the implementation. Keep shared functions focused and give them descriptive names.

## UI Preferences

- Use [ui.razeev.com](https://ui.razeev.com) as the primary source for UI components. Check for an existing component there before building a custom one.
- Use standard card styling. Do not use guide cards or decorative guide-card treatments.

## Project Structure & Commands

- `app/` contains pages, the dashboard, authentication screens, MCP/API routes, and OAuth metadata.
- `components/` contains reusable UI components; `lib/` contains authentication, connection storage, MCP forwarding, security, and database modules.
- `scripts/` contains database setup and smoke checks; `lib/**/*.test.ts` contains focused unit and protocol tests.
- Run `bun run dev` for local development, `bun test` for tests, `bun run lint` for ESLint, `bunx tsc --noEmit` for type checking, and `bun run build` for a production build.
- Run `bun run db:migrate` after configuring `DATABASE_URL` and `ENCRYPTION_KEY`. Use `bun --conditions=react-server scripts/smoke-db.ts` to verify database ownership and encryption behavior.

## Testing & Changes

- Keep tests focused on security boundaries, ownership checks, validation, MCP protocol behavior, and connection failure handling. Name tests after the behavior they verify.
- Use clear imperative commit messages such as `Add MCP connection validation`. Pull requests should explain the user-visible behavior, list validation commands, and include screenshots for UI changes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
