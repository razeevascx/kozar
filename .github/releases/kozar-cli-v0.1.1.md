Kozar CLI lets you discover and call MCP tools from your terminal. Use it with the Kozar gateway or connect directly to a local server without a Kozar account.

## What you can do

- Save local stdio commands and Streamable HTTP endpoints by name.
- Test a connection, search tools, inspect schemas and call tools with JSON input.
- Use `kozar serve` to connect a desktop AI client to a saved server over stdio.
- Share local server names and transport types with a compatible Kozar dashboard using `kozar sync`. Local tools continue to run on your machine.

## Install

Download the **kozar** archive for your computer below. Choose **darwin** for macOS, **linux** for Linux or **windows** for Windows. Use **arm64** for Apple silicon and other Arm64 devices, or **amd64** for Intel and AMD 64-bit processors.

Extract the archive and put `kozar` or `kozar.exe` in a directory on your PATH. No Go installation is required. The binaries are unsigned. Compare your archive’s SHA-256 digest with the matching entry in `SHA256SUMS`.

## Try it

```sh
kozar version
kozar --help
```

For a running local server, substitute its address below.

```sh
kozar add demo http://127.0.0.1:3001/mcp
kozar --server demo test
kozar --server demo tools
```

For the hosted gateway, set `KOZAR_TOKEN` to a generated gateway token and run `kozar servers`. Keep tokens out of command arguments.

[CLI reference](https://github.com/razeevascx/kozar/blob/kozar-cli-v0.1.1/kozar-cli/README.md)
