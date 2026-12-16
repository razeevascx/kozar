package main

import (
	"errors"
	"flag"
	"fmt"
	"os"
	"strconv"
	"strings"
)

const banner = `
░██     ░██
░██    ░██
░██   ░██    ░███████  ░█████████  ░██████   ░██░████
░███████    ░██    ░██      ░███        ░██  ░███
░██   ░██   ░██    ░██    ░███     ░███████  ░██
░██    ░██  ░██    ░██  ░███      ░██   ░██  ░██
░██     ░██  ░███████  ░█████████  ░█████░██ ░██

`

func terminalBanner(file *os.File) string {
	info, err := file.Stat()
	if err != nil || info.Mode()&os.ModeCharDevice == 0 {
		return ""
	}
	if os.Getenv("NO_COLOR") != "" || os.Getenv("TERM") == "dumb" {
		return banner
	}
	lines := strings.Split(strings.Trim(banner, "\n"), "\n")
	for i, line := range lines {
		// Fade from cornflower blue to Kozar's royal blue (#365ce6).
		step := len(lines) - 1 - i
		lines[i] = fmt.Sprintf("\x1b[38;2;%d;%d;%dm%s\x1b[0m", 54+10*step, 92+11*step, 230+4*step, line)
	}
	return "\n" + strings.Join(lines, "\n") + "\n\n"
}

const usage = banner + `Kozar — manage MCP servers and run tools

Usage: kozar <group> <command> [options]

  auth       Sign in, check your session or sign out
  completion Generate shell completion scripts
  init       Add Kozar to your AI client
  import     Copy existing MCP servers into Kozar
  mcp        Manage servers, check connections and sync the dashboard
  serve      Open a dashboard or run an MCP bridge
  skills     Install the Kozar CLI guide for AI agents
  tools      List, search, inspect and call tools
  version    Show the installed version

Try:
  kozar auth login
  kozar mcp add demo http://127.0.0.1:3001/mcp
  kozar mcp test demo
  kozar tools list --server demo

Add -h or --help to any command for guidance.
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

const serveMenu = `Where would you like to view your MCP servers?

  %[1]s serve web
    View local and remote servers together on this computer.

  %[1]s serve remote
    Manage your connections in the Kozar dashboard.
`

var help = map[string]string{
	"init": `Usage: kozar init [CLIENT] [--config PATH] [--dry-run] [--json]

Add Kozar to an AI client. Run without a client to choose one.
Existing servers stay in place. Restart the client and approve Kozar.
` + clientHelp,
	"import": `Usage: kozar import [CLIENT] [--config PATH] [--server NAME] [--local] [--dry-run] [--json]

Copy trusted servers into your saved Kozar list. Use --server for one entry.
Import syncs saved names and connection types to Connections. Use --local to skip sync.
Review commands and arguments before importing. No server will start.
` + clientHelp,
	"completion": completionHelp,
	"version":    "Usage: kozar version [--json]\nShow the installed version of Kozar.\n",
	"skills": `Usage: kozar skills [install] [--local] [--json]

Install the bundled Kozar guide at ~/.agents/skills/kozar/SKILL.md.
Use --local to install in the current project instead.
`,
	"serve": serveMenu,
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
  sync tools               Start saved servers and sync their tool names once
  sync tools --server NAME -  Read a JSON list of tool names from stdin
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
			if flags.Lookup(key) == nil {
				names := []string{"help"}
				flags.VisitAll(func(f *flag.Flag) { names = append(names, f.Name) })
				if match := closest(key, names); match != "" {
					return nil, "", fmt.Errorf("Unknown option. Did you mean --%s?", match)
				}
				return nil, "", errors.New("Unknown option. Run kozar -h to see available commands.")
			}
			if key != "dry-run" && key != "json" && key != "no-browser" && key != "local" && !inline && len(argv) > 1 {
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
	if len(words) > 1 && (words[0] == "init" || words[0] == "import") {
		words[1] = clientChoice(words[1])
		if _, err := strconv.Atoi(words[1]); err == nil {
			return nil, "", fmt.Errorf("choose a client from 1 to 5. Run kozar %s -h to see the list", words[0])
		}
	}
	if err := validateCommands(words); err != nil {
		return nil, "", err
	}
	group := words[0]
	if showHelp {
		switch group {
		case "list", "add", "remove", "test", "servers", "sync":
			return nil, help["mcp"], nil
		case "search", "schema", "call":
			return nil, help["tools"], nil
		}
	}
	if group == "completion" {
		if showHelp || len(words) == 1 || words[1] == "help" {
			return nil, completionHelp, nil
		}
		if len(words) != 2 || flags.NFlag() != 0 {
			return nil, "", errors.New("Run kozar completion zsh or kozar completion bash.")
		}
		return words, "", nil
	}
	if group == "serve" && len(words) > 1 && (words[1] == "web" || words[1] == "remote") {
		if showHelp || len(words) == 3 && words[2] == "help" {
			if words[1] == "web" {
				return nil, "Usage: kozar serve web [--config PATH] [--no-browser]\nOpen a local list of saved and remote MCP servers.\n", nil
			}
			return nil, "Usage: kozar serve remote\nOpen the hosted Connections dashboard.\n", nil
		}
		return words, "", nil
	}
	if group == "serve" && !showHelp && !(len(words) > 1 && words[1] == "help") {
		words = append([]string{"mcp"}, words...)
		group = "mcp"
	}
	if group == "skills" && !showHelp && (len(words) == 1 || words[1] != "help") {
		return words, "", nil
	}
	guide, grouped := help[group]
	if group == "serve" {
		command := "kozar"
		if os.Getenv("npm_lifecycle_event") == "cli:local" {
			command = "bun run cli:local"
		}
		guide = fmt.Sprintf(serveMenu, command)
	}
	if group == "mcp" && len(words) == 1 && !showHelp {
		return []string{"list"}, "", nil
	}
	if showHelp || grouped && (len(words) == 1 && group == "auth" || len(words) > 1 && words[1] == "help") {
		if guide == "" {
			guide = usage + options
		}
		return nil, guide, nil
	}
	if !grouped || len(words) == 1 || group == "init" || group == "import" || group == "auth" {
		return words, "", nil
	}
	cmd := words[1]
	switch group {
	case "mcp":
		if cmd == "rm" {
			cmd = "remove"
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
		if cmd == "list" {
			cmd = "tools"
		}
	}
	words[1] = cmd
	return words[1:], "", nil
}
