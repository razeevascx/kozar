## Kozar CLI v0.2.0

Download the archive for your operating system and processor, extract it, and put `kozar` or `kozar.exe` on your PATH. Run `kozar version` to check the installation.

### Serve an MCP connection

Use `kozar serve demo` as your AI client's stdio command for a saved server named demo. The existing `kozar mcp serve demo` and `kozar serve --server demo` forms still work. Use `kozar serve --include demo` to combine it with the gateway.

### Manage agent skills

```sh
kozar skill create review --local
kozar skill list --local
kozar skill show review --local
kozar skill add .agents/skills/review
```

Edit the generated instructions before installing them. The default location is ~/.agents/skills. With `--local`, commands use .agents/skills in the current directory. Add copies only SKILL.md. Remove leaves other files in place.

### Sign in through your browser

Run `kozar auth login`, check that the browser and terminal codes match, and approve access. Use `--no-browser` to open the link yourself. Browser sign-in grants discovery access. Running remote tools requires a gateway token with execution permissions.

Use `kozar mcp list` to see connections and `kozar tools list` to discover tools. Add `--json` for scripts.

## Verify your download

Each executable has a detached Sigstore signature from Kozar’s GitHub Actions workflow. Download the matching `.binary.sigstore.json` file alongside your archive. Extract the executable and verify it with [Cosign](https://docs.sigstore.dev/cosign/verifying/verify/) before running it.

For Linux on Intel or AMD, run the following from the download folder. For other platforms, substitute the corresponding bundle name and executable name.

```sh
cosign verify-blob --bundle kozar_0.2.0_linux_amd64.tar.gz.binary.sigstore.json \
  --certificate-identity "https://github.com/razeevascx/kozar/.github/workflows/release.yml@refs/heads/main" \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
  ./kozar
```

To verify the checksum list, use `SHA256SUMS.sigstore.json` as the bundle and `SHA256SUMS` as the input. Cosign should report `Verified OK`. Apple Developer ID signing, notarization and Windows Authenticode signing are not included.
