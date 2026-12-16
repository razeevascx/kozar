Kozar MCP is the private Go service for operators running a compatible Kozar Next.js gateway. For a terminal client or local MCP servers, download [Kozar CLI](https://github.com/razeevascx/kozar/releases/tag/kozar-cli-v0.1.1).

## What’s included

- Discover tools across remote MCP servers and inspect tool schemas.
- Forward authorized tool calls and isolate failures so healthy servers remain available.
- Accept signed requests from the Next.js gateway, which handles authentication, permissions and credential storage.

## Deploy

1. Download the **kozar-mcp** archive for your host. Choose **linux**, **darwin** (macOS) or **windows**, then **amd64** (Intel/AMD) or **arm64** (including Apple silicon).
2. Check the archive against `SHA256SUMS` and extract the executable. These binaries are unsigned.
3. Configure a dedicated random `KOZAR_MCP_SECRET` of at least 32 bytes on both services. Start `kozar-mcp` or `kozar-mcp.exe`. The default listener is `127.0.0.1:8080`.
4. On a Next.js deployment with the Go bridge enabled, set `KOZAR_MCP_URL` to `http://127.0.0.1:8080/mcp` for a same-host deployment and restart Next.js.

Keep the listener private. AI clients continue to use the public Next.js endpoint. The executable requires the signed-request bridge and cannot replace the public gateway on its own.

[Deployment and configuration](https://github.com/razeevascx/kozar/blob/kozar-mcp-v0.1.1/kozar-mcp/README.md)
