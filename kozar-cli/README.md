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

Generate a gateway token in [Agents](https://kozar.razeev.com/dashboard/agents) under Custom AI. Run `kozar auth login` and paste it at the hidden prompt. Kozar checks the token against the configured gateway before saving it in your OS keyring. Login also accepts a token on standard input. Never put a token in a command argument.

```sh
kozar auth login
kozar auth status
kozar mcp servers
```

Use `kozar auth logout` to forget the saved login for the current gateway. Revoking a token in Agents disables it everywhere. For automation or systems without a keyring, set `KOZAR_TOKEN`. It takes precedence over saved credentials and remains set until you unset it in your shell.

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

The bridge exposes one target's tools over stdio and opens no listening port. Restart it to refresh the tool list. For Kozar gateway tools, use `["mcp", "serve"]` and provide the gateway token in the client's environment.

Run `go test -race ./...` and `go vet ./...` from this directory. Integration tests use temporary local servers.

## Show local servers on the dashboard

Sign in with `kozar auth login` or set `KOZAR_TOKEN`. Use one token per machine because each sync replaces the inventory for that token. For self-hosting, set `KOZAR_URL` to the public Next.js MCP endpoint and apply the database schema with `bun run db:migrate` from the repository root.

Run `kozar mcp sync` while you want live updates. The CLI reads saved stdio and loopback HTTP targets every 30 seconds and sends their names and transport types. Overview and Connections refresh every 30 seconds while visible. The CLI appears offline after 90 seconds without a check-in. This status measures sync activity only. Test an individual server with `kozar mcp test demo`.

Use `kozar mcp sync once` for a single snapshot. Stop ongoing sync with Ctrl+C before running `kozar mcp sync clear` to remove the saved dashboard inventory. Sync never starts commands or makes local tools callable through the hosted gateway.
