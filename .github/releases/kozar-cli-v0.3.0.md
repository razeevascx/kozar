## Kozar CLI v0.3.0

You can now connect an AI client to Kozar, import its existing MCP servers, and inspect your connections from a local dashboard.

### Set up a client

Run `kozar init` to add the gateway or `kozar import` to copy supported servers from Cursor, Claude Code, VS Code, Gemini CLI, or Codex. Preview changes first with `--dry-run`.

```sh
kozar init cursor --dry-run
kozar import cursor --dry-run
```

Import leaves the original client file unchanged. When signed in, use `kozar import --local` to skip syncing server names and connection types to Kozar.

### Inspect connections

Run `kozar serve web` for a read-only local dashboard or `kozar serve remote` for the hosted Connections page. If you have a saved server named `web` or `remote`, use `kozar serve --server web` or `kozar serve --server remote` to launch its bridge.

### Shell completion and agent guide

- Generate tab completion with `kozar completion zsh` or `kozar completion bash`.
- Run `kozar skills` to install the bundled guide for AI agents. Add `--local` to install it for the current project.

**Upgrade note** — The previous `kozar skill` management commands have been removed. The new `kozar skills` installer preserves existing files.

### Install

Download the archive for your platform and extract the executable into a directory on your PATH. Run `kozar version` to confirm it reports `0.3.0`.

## Verify your download

Each executable has a detached Sigstore signature from Kozar’s GitHub Actions workflow. Download the matching `.binary.sigstore.json` file alongside your archive. Extract the executable and verify it with [Cosign](https://docs.sigstore.dev/cosign/verifying/verify/) before running it.

For Linux on Intel or AMD, run the following from the download folder. For other platforms, substitute the corresponding bundle name and executable name.

```sh
cosign verify-blob --bundle kozar_0.3.0_linux_amd64.tar.gz.binary.sigstore.json \
  --certificate-identity "https://github.com/razeevascx/kozar/.github/workflows/release.yml@refs/heads/main" \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
  ./kozar
```

To verify the checksum list, use `SHA256SUMS.sigstore.json` as the bundle and `SHA256SUMS` as the input. Cosign should report `Verified OK`. Apple Developer ID signing, notarization and Windows Authenticode signing are not included.
