# Kozar CLI

## Install from npm

With Node.js 20 or later, install the CLI globally.

```sh
npm install -g @razeev.ascx/kozar
kozar version
```

## Local npm package

With Node.js 20 or later, install the local tarball from the repository root.

```sh
npm install --global --offline --ignore-scripts ./kozar-cli/bin/razeev.ascx-kozar-$(cat kozar-cli/VERSION).tgz
kozar version
```

The tarball includes the macOS, Linux, and Windows binaries for x64 and ARM64.
The launcher selects the matching executable and passes through arguments and standard streams.

To rebuild from a published CLI release, run these commands from the repository root.
They require GitHub CLI, Python 3, and npm.

```sh
version=$(cat kozar-cli/VERSION)
gh release download "kozar-cli-v$version" --repo razeevascx/kozar \
  --dir "kozar-cli/bin/npm-assets/$version" --skip-existing \
  --pattern SHA256SUMS --pattern '*.tar.gz' --pattern '*.zip'
npm run pack:npm --workspace kozar-cli
```

The packer checks each archive against the supplied `SHA256SUMS` and writes
`kozar-cli/bin/razeev.ascx-kozar-<version>.tgz`. It also accepts a directory produced by
`scripts/package-go.sh cli` as an argument after `--`. It never publishes to npm.

## Build from source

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

## Set up an AI client or import its servers

Run `kozar init` to choose a client. Kozar adds its HTTP gateway to the client’s MCP settings. Restart the client, enable Kozar and approve access when prompted. No gateway token is written to the file. If a different Kozar connection already exists, setup stops.

Run `kozar import` to choose a client and copy its supported servers into Kozar on this computer. Import leaves the source file alone and never starts a server. When signed in, a successful import updates Connections once with the names and connection types of all saved servers. Use `kozar import --local` to skip that update. Run `kozar mcp sync once` to publish an existing list. Use `--dry-run` to preview either operation.

```sh
kozar init cursor --dry-run
kozar init cursor
kozar import cursor --dry-run
kozar import cursor --server files
kozar mcp list --local
```

| Client   | Default settings                                    |
| -------- | --------------------------------------------------- |
| `cursor` | `~/.cursor/mcp.json`                                |
| `claude` | Claude Code in the current project at `.mcp.json`   |
| `vscode` | Current project at `.vscode/mcp.json`               |
| `gemini` | `~/.gemini/settings.json`                           |
| `codex`  | `$CODEX_HOME/config.toml` or `~/.codex/config.toml` |

For these two commands, `--config PATH` selects the client file. For example, run `kozar import --config ./mcp.json` for a file containing `mcpServers`. Use plain JSON without comments or trailing commas, or Codex TOML. JSON files may be reformatted by setup.

Only import configurations you trust. Check command arguments for private values because they are saved as written. Import skips duplicate names, disabled entries, the Kozar gateway, embedded environment settings, headers and unsupported options. Use `kozar mcp add` with `--token-env` or `--env` to configure credentials separately.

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

Run `kozar mcp sync` while you want live updates. The CLI sends the names and connection types of all saved servers every 30 seconds, including external HTTP servers. External entries appear under **Remote servers**. Their URLs, credentials and commands stay on the device. Overview and Connections refresh every 30 seconds while visible. The CLI appears offline after 90 seconds without a check-in. This status measures sync activity only. Test an individual server with `kozar mcp test demo`.

Use `kozar mcp sync once` for a single snapshot. Stop ongoing sync with Ctrl+C before running `kozar mcp sync clear` to remove the saved dashboard inventory. Sync never starts commands or makes local tools callable through the hosted gateway.

## View MCP servers

Run `kozar serve web` to open a read-only page on this computer. Refresh the page to reload saved and remote servers. If you're signed out, run `kozar auth login` in another terminal and refresh. Press Ctrl+C to stop the page. Use `--no-browser` to print the link without opening it.

Run `kozar serve remote` to open Connections on the active Kozar site. The default site is kozar.razeev.com. If you set `KOZAR_URL`, the browser uses its origin.

For saved servers named `web` or `remote`, use `kozar serve --server web` or `kozar serve --server remote` to start the stdio bridge.

## Give your AI agent the Kozar guide

Run `kozar skills` to install the bundled guide at `~/.agents/skills/kozar/SKILL.md`. Use `kozar skills --local` to install it under the current project's `.agents/skills` instead. The installer preserves existing files.

The guide teaches agents to find the tools available to your account, inspect their schemas, and call them with JSON input. It contains no credentials or saved server data.

## Complete commands with Tab

With `kozar` on your PATH, run the line for your shell.

- Zsh — `source <(kozar completion zsh)`
- Bash — `eval "$(kozar completion bash)"`

Add the same line to `~/.zshrc` or `~/.bashrc` to enable it in future terminals.
Type `kozar mcp li` and press Tab to complete `list`. Try `kozar serve web --no` for `--no-browser`.
