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

## Local servers

Local connections work without a Kozar account. Replace the example paths, port and tool name with those of your server. Place flags before the command.

```sh
kozar tools -- /absolute/path/to/my-mcp-server
kozar add demo -- /absolute/path/to/my-mcp-server
kozar --server demo test
kozar --server demo tools
kozar --server demo schema echo
printf '%s' '{"text":"hello"}' | kozar --server demo call echo -
```

Each stdio invocation starts a fresh process. Use trusted executables and absolute paths. The CLI runs them directly with your user permissions and a limited environment. Pass additional variables by name with `kozar --env SERVICE_KEY add myservice -- /path/to/server`.

For a running Streamable HTTP server, use a direct URL or save it by name. Plain HTTP is limited to loopback addresses. Use HTTPS elsewhere.

```sh
kozar --url http://127.0.0.1:3001/mcp test
kozar add local http://127.0.0.1:3001/mcp
kozar --server local search echo
kozar --server local call echo '{"text":"hello"}'
kozar list
kozar remove local
```

For HTTP bearer authentication, use `--token-env SERVICE_TOKEN` before `add` or alongside `--url`. The CLI saves URLs, arguments and environment variable names in plaintext in `kozar/servers.json` under the OS user configuration directory. Keep secrets out of arguments and URLs. Use `--config PATH` to select another trusted file. Local targets stay on this machine.

## Kozar gateway

Set `KOZAR_TOKEN` in your environment using a generated dashboard token. With no target selected, the CLI sends it to `https://kozar.razeev.com/mcp`. For a self-hosted deployment set `KOZAR_URL` to your trusted Next.js MCP endpoint. The CLI supports bearer tokens without an interactive OAuth flow.

```sh
kozar test
kozar servers
kozar search issues
kozar schema github_search
kozar call github_search '{"query":"bug"}'
```

Use the tool names and arguments returned by search and schema. Use `--offset N` before search or servers for pagination.

## AI clients

Configure a stdio MCP client to launch the CLI with a saved target.

```json
{
  "mcpServers": {
    "demo": {
      "command": "/absolute/path/to/kozar-cli/bin/kozar",
      "args": ["--server", "demo", "serve"]
    }
  }
}
```

The bridge exposes one target's tools over stdio and opens no listening port. Restart it to refresh the tool list. For Kozar gateway tools, use `["serve"]` and provide the gateway token in the client's environment.

Run `go test -race ./...` and `go vet ./...` from this directory. Integration tests use temporary local servers.

## Show local servers on the dashboard

Set `KOZAR_TOKEN` to a generated gateway token for your account. Use one token per machine because each sync replaces the inventory for that token. For self-hosting, set `KOZAR_URL` to the public Next.js MCP endpoint and apply the database schema with `bun run db:migrate` from the repository root.

Run `kozar sync` while you want live updates. The CLI reads saved stdio and loopback HTTP targets every 30 seconds and sends their names and transport types. Overview and Connections refresh every 30 seconds while visible. The CLI appears offline after 90 seconds without a check-in. This status measures sync activity only. Test an individual server with `kozar --server demo test`.

Use `kozar sync once` for a single snapshot. Stop ongoing sync with Ctrl+C before running `kozar sync clear` to remove the saved dashboard inventory. Sync never starts commands or makes local tools callable through the hosted gateway.
