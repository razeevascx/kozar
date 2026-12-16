package main

import (
	"errors"
	"flag"
	"fmt"
	"strings"
)

const usage = `Kozar — manage MCP servers and run tools

Usage: kozar <group> <command> [options]

  auth       Sign in, check your session or sign out
  mcp        Manage servers, check connections and sync the dashboard
  tools      List, search, inspect and call tools
  version    Show the installed version

Try:
  kozar auth login
  kozar mcp add demo http://127.0.0.1:3001/mcp
  kozar mcp test demo
  kozar tools list --server demo

Run "kozar <group> --help" to see its commands.
`

const options = `
Options:
  --server NAME       Use a saved name or remote:NAME
  --url URL           Connect to a Streamable HTTP endpoint
  --token-env NAME    Read a direct HTTP token from this variable
  --env NAMES         Pass comma-separated environment names to a child
  --config PATH       Use another servers.json
  --timeout DURATION  Request timeout (default 2m)
  --offset N          Gateway search or server list offset
  --json              Print machine-readable output

Without a target, tool commands use the Kozar gateway.
`

var help = map[string]string{
	"auth": `Usage: kozar auth <command> [--json]

  login      Sign in through your browser. Add --no-browser to print the link instead
  status     Check the current gateway login
  logout     Remove the saved token from this device

Approve only if the code in your browser matches the one in this terminal.
KOZAR_TOKEN takes precedence over a saved login. KOZAR_URL selects a gateway.
`,
	"mcp": `Usage: kozar mcp <command> [options]

  list [--local]           List saved and remote servers. Use --local to skip the gateway
  add NAME URL             Save a Streamable HTTP endpoint
  add NAME -- CMD [ARGS]   Save a trusted local stdio command
  remove NAME              Forget a saved server
  test [NAME]              Check the server or gateway connection
  servers                  List servers approved on the gateway
  serve [NAME]             Bridge a saved server, remote:NAME or the gateway over stdio
  serve --include NAME     Add a saved server to the gateway bridge (repeatable)
  sync [once|clear]        Sync local server names and transports every 30 seconds
                           Use once for a single update or clear to remove the dashboard list
` + options,
	"tools": `Usage: kozar tools <command> [options]

  list                 List advertised tools
  search QUERY         Find tools by name or description
  schema NAME          Inspect a tool's input and output schema
  call NAME [JSON|-]   Run a tool with JSON arguments or read from stdin

Examples:
  kozar tools search issues
  kozar tools list -- ./my-mcp-server
  kozar tools call echo '{"text":"hello"}' --server demo
` + options,
}

// The caller separates child arguments at -- before parsing Kozar options.
func parseCommands(flags *flag.FlagSet, argv []string) ([]string, string, error) {
	var words []string
	showHelp := false
	for len(argv) > 0 {
		if argv[0] == "--help" || argv[0] == "-h" {
			showHelp = true
			argv = argv[1:]
			continue
		}
		if strings.HasPrefix(argv[0], "-") && argv[0] != "-" {
			n := 1
			key, _, inline := strings.Cut(strings.TrimLeft(argv[0], "-"), "=")
			if flags.Lookup(key) != nil && key != "json" && key != "no-browser" && key != "local" && !inline && len(argv) > 1 {
				n++
			}
			if err := flags.Parse(argv[:n]); err != nil {
				return nil, "", err
			}
			argv = argv[n:]
			continue
		}
		words = append(words, argv[0])
		argv = argv[1:]
	}
	if len(words) > 0 && words[0] == "help" {
		showHelp = true
		words = words[1:]
	}
	if len(words) == 0 {
		return nil, usage, nil
	}
	group := words[0]
	guide, grouped := help[group]
	if group == "mcp" && len(words) == 1 && !showHelp {
		return []string{"list"}, "", nil
	}
	if showHelp || grouped && (len(words) == 1 && group != "tools" || len(words) > 1 && words[1] == "help") {
		if guide == "" {
			guide = usage + options
		}
		return nil, guide, nil
	}
	if !grouped || len(words) == 1 || group == "auth" {
		return words, "", nil
	}
	cmd := words[1]
	switch group {
	case "mcp":
		switch cmd {
		case "list", "add", "remove", "test", "serve", "sync", "servers":
		case "rm":
			cmd = "remove"
		default:
			return nil, "", fmt.Errorf("unknown MCP command %q. See kozar mcp --help", cmd)
		}
		if (cmd == "test" || cmd == "serve") && len(words) == 3 {
			if flags.Lookup("server").Value.String() != "" {
				return nil, "", errors.New("specify the server only once")
			}
			if err := flags.Set("server", words[2]); err != nil {
				return nil, "", err
			}
			words = words[:2]
		}
	case "tools":
		switch cmd {
		case "list":
			cmd = "tools"
		case "schema", "search", "call":
		default:
			return nil, "", fmt.Errorf("unknown tools command %q. See kozar tools --help", cmd)
		}
	}
	words[1] = cmd
	return words[1:], "", nil
}
