# Kozar CLI

Use Go 1.27 or later. From the repository root, run the CLI tasks through Turborepo.

```sh
bunx turbo run build lint test --filter=kozar-cli
./kozar-cli/bin/kozar --help
```

For a standalone Go build, start from the repository root.

```sh
cd kozar-cli
go build -o bin/kozar .
export PATH="$PWD/bin:$PATH"
kozar --help
```

## Commands

Run `kozar auth --help`, `kozar mcp --help` or `kozar tools --help` for group-specific help. Results default to readable text. Add `--json` for scripts. Existing flat commands remain aliases. The stdio bridge always uses MCP protocol messages.

## Sign in

Run `kozar auth login`, match the code in your browser with the code in your terminal, and choose Approve. If the browser does not open, run `kozar auth login --no-browser` and open the printed link. Kozar verifies the token before saving it in your OS keyring for that gateway.

```sh
kozar auth login
kozar auth status
kozar mcp servers
```

Use `kozar auth logout` to forget the saved login for the current gateway. Revoking a token in Agents disables it everywhere. For automation or systems without a keyring, set `KOZAR_TOKEN`. It takes precedence over saved credentials and remains set until you unset it in your shell.

## Local gateway

Set `APP_URL=http://localhost:3000` in the root `.env.local` and start `bun run dev`. In another terminal, run these commands from the repository root. The local script targets `http://localhost:3000/mcp` for each command.

```sh
bun run --silent cli:local auth login
bun run --silent cli:local auth status
bun run --silent cli:local mcp servers
```

## Find and select servers

Run `kozar mcp` or `kozar mcp list` to see saved targets and the remote connections available to your gateway login. This reads the server directory without starting saved commands. Use `kozar mcp list --local` for saved targets only, or `kozar mcp servers` for gateway connections only. If the gateway fails, the combined list still prints saved targets and reports the error.

A saved `github` and a gateway connection called `remote:github` can coexist. Use the dashboard name after `remote:` (case-insensitive). If names overlap, use the full identifier from `kozar mcp list --json`. Use exact tool names from the tool list.

```sh
kozar mcp test remote:github
kozar tools list --server remote:github
kozar tools search issues --server remote:github
kozar tools schema github_search --server remote:github
kozar tools call github_search '{"query":"bug"}' --server remote:github
```

Remote requests use the gateway's existing permissions. Browser login grants discovery only. To run remote tools, use a gateway token with tool execution enabled. Manage remote connections in the dashboard. The CLI’s add and remove commands modify the local registry only.

## Local servers

Local connections work without a Kozar account. Replace the example paths, port and tool name with those of your server. Place options before or after the command and before the child executable separator (`--`).

```sh
kozar tools list -- /absolute/path/to/my-mcp-server
kozar mcp add demo -- /absolute/path/to/my-mcp-server
kozar mcp test demo
kozar tools list --server demo
kozar tools schema echo --server demo
printf '%s' '{"text":"hello"}' | kozar tools call echo - --server demo
```

Each stdio invocation starts a fresh process. Use trusted executables and absolute paths. The CLI runs them directly with your user permissions and a limited environment. Pass additional variables by name with `kozar mcp add --env SERVICE_KEY myservice -- /path/to/server`.

For a running Streamable HTTP server, use a direct URL or save it by name. Plain HTTP is limited to loopback addresses. Use HTTPS elsewhere.

```sh
kozar mcp test --url http://127.0.0.1:3001/mcp
kozar mcp add local http://127.0.0.1:3001/mcp
kozar tools search echo --server local
kozar tools call echo --server local '{"text":"hello"}'
kozar mcp list
kozar mcp remove local
```

For HTTP bearer authentication, use `--token-env SERVICE_TOKEN` before `add` or alongside `--url`. The CLI saves URLs, arguments and environment variable names in plaintext in `kozar/servers.json` under the OS user configuration directory. Keep secrets out of arguments and URLs. Use `--config PATH` to select another trusted file. Local targets stay on this machine.

## Kozar gateway

Sign in or set `KOZAR_TOKEN`. With no target selected, the CLI sends it to `https://kozar.razeev.com/mcp`. For a self-hosted deployment set `KOZAR_URL` to your trusted Next.js MCP endpoint. The CLI supports bearer tokens without an interactive OAuth flow.

```sh
kozar mcp test
kozar mcp servers
kozar tools search issues
kozar tools schema github_search
kozar tools call github_search '{"query":"bug"}'
```

Use the tool names and arguments returned by search and schema. Use `--offset N` before search or servers for pagination.

## AI clients

Configure a stdio MCP client to launch the CLI with a saved target.

```json
{
  "mcpServers": {
    "demo": {
      "command": "/absolute/path/to/kozar-cli/bin/kozar",
      "args": ["mcp", "serve", "demo"]
    }
  }
}
```

The bridge uses stdio and opens no listening port. Restart it to refresh the tool list. Choose one of these commands as the client launch command.

- `kozar mcp serve demo` exposes one saved server.
- `kozar mcp serve remote:github` exposes the selected connection's prefixed tools using schemas from the gateway.
- `kozar mcp serve` exposes the gateway's search, schema and permitted call operations.
- `kozar mcp serve --include demo --include files` also exposes those saved targets as `local.demo.TOOL` and `local.files.TOOL`. Each included command starts with your local permissions. Only include servers you trust. If a connection fails, the bridge reports it on stderr and keeps healthy connections available.

Use the same OS keyring or pass `KOZAR_TOKEN` in the client's environment for gateway access. Local tool calls stay on this device.

Run `go test -race ./...` and `go vet ./...` from this directory. Integration tests use temporary local servers.

## Show local servers on the dashboard

Sign in with `kozar auth login` or set `KOZAR_TOKEN`. Use one token per machine because each sync replaces the inventory for that token. For self-hosting, set `KOZAR_URL` to the public Next.js MCP endpoint and apply the database schema with `bun run db:migrate` from the repository root.

Run `kozar mcp sync` while you want live updates. The CLI reads saved stdio and loopback HTTP targets every 30 seconds and sends their names and transport types. Overview and Connections refresh every 30 seconds while visible. The CLI appears offline after 90 seconds without a check-in. This status measures sync activity only. Test an individual server with `kozar mcp test demo`.

Use `kozar mcp sync once` for a single snapshot. Stop ongoing sync with Ctrl+C before running `kozar mcp sync clear` to remove the saved dashboard inventory. Sync never starts commands or makes local tools callable through the hosted gateway.
