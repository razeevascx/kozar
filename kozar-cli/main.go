// Command kozar is a local MCP client and stdio bridge.
package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"
	"os/signal"
	"slices"
	"strings"
	"time"
)

const version = "0.1.0"
const usage = `kozar — use Kozar or a local MCP server

Usage: kozar [options] command [arguments] [-- executable args...]

  test                      Connect and show server identity
  tools                     List advertised MCP tools with schemas
  servers                   List approved servers on the Kozar gateway
  search QUERY              Search available tools
  schema NAME               Inspect a tool's input and output schema
  call NAME [JSON|-]        Run a tool with an object or read JSON from stdin
  serve                     Expose the selected tools to an MCP client via stdio
  add NAME URL              Save a Streamable HTTP server
  add NAME -- CMD [ARGS]    Save a trusted stdio server
  sync [once|clear]         Publish local names and transports to your dashboard
  list                      List saved targets and transports
  remove NAME               Forget a saved target
  version                   Print CLI version

Options (before command):
  --server NAME             Use a saved target
  --url URL                 Connect directly to a Streamable HTTP server
  --token-env NAME          Read a direct HTTP bearer token from this variable
  --env NAMES               Pass comma-separated environment names to a child
  --timeout DURATION        Request timeout (default 2m)
  --offset N                Gateway search/servers page offset
  --config PATH             Override the per-user servers.json file

Without a target, use KOZAR_URL (default https://kozar.razeev.com/mcp)
and a generated gateway token from KOZAR_TOKEN.

Examples:
  kozar tools -- ./my-mcp-server
  kozar add demo http://127.0.0.1:3001/mcp
  kozar --server demo call echo '{"text":"hello"}'
  kozar search issues
`

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt)
	err := run(ctx, os.Args[1:], os.Stdin, os.Stdout)
	stop()
	if err != nil {
		fmt.Fprintln(os.Stderr, "kozar:", err)
		os.Exit(1)
	}
}

func run(ctx context.Context, argv []string, in io.Reader, out io.Writer) error {
	flags := flag.NewFlagSet("kozar", flag.ContinueOnError)
	flags.SetOutput(io.Discard)
	name := flags.String("server", "", "")
	endpoint := flags.String("url", "", "")
	token := flags.String("token-env", "", "")
	env := flags.String("env", "", "")
	timeout := flags.Duration("timeout", 2*time.Minute, "")
	path := flags.String("config", "", "")
	offset := flags.Int("offset", 0, "")
	var command []string
	if i := slices.Index(argv, "--"); i >= 0 {
		command = argv[i+1:]
		argv = argv[:i]
		if len(command) == 0 {
			return errors.New("missing executable after --")
		}
	}
	err := flags.Parse(argv)
	if errors.Is(err, flag.ErrHelp) || len(argv) == 0 || flags.Arg(0) == "help" {
		_, err = io.WriteString(out, usage)
		return err
	}
	if err != nil {
		return err
	}
	cmd := flags.Arg(0)
	if cmd == "version" {
		_, err = fmt.Fprintln(out, version)
		return err
	}
	if cmd == "" {
		return errors.New("missing command, see kozar --help")
	}
	params := flags.Args()[1:]
	if *timeout <= 0 || *offset < 0 {
		return errors.New("invalid timeout or offset")
	}
	t := target{URL: *endpoint, Command: command, TokenEnv: *token}
	if *env != "" {
		t.Env = strings.Split(*env, ",")
	}
	manage := cmd == "add" || cmd == "list" || cmd == "remove"
	if manage || cmd == "sync" || *name != "" {
		if *path == "" {
			*path, err = configPath()
			if err != nil {
				return err
			}
		}
		if cmd == "sync" {
			if *name != "" || *endpoint != "" || *env != "" || *token != "" || *offset != 0 || len(command) > 0 {
				return errors.New("sync uses the configured gateway and local registry")
			}
			return syncDashboard(ctx, *path, params, out)
		}
		reg, err := loadRegistry(*path)
		if err != nil {
			return err
		}
		if manage {
			if *name != "" || *endpoint != "" {
				return errors.New("supply the target after add, not with --server or --url")
			}
			return manageTargets(*path, reg, cmd, params, t, out)
		}
		if t.URL != "" || len(t.Command) > 0 || t.TokenEnv != "" || len(t.Env) > 0 {
			return errors.New("--server cannot be combined with other target settings")
		}
		t, err = reg.lookup(*name)
		if err != nil {
			return err
		}
	}
	gateway := *name == "" && t.URL == "" && len(command) == 0
	if gateway {
		if *token != "" || *env != "" {
			return errors.New("use --url or a stdio command for custom credentials")
		}
		t.URL = gatewayURL()
		t.TokenEnv = "KOZAR_TOKEN"
	}
	switch cmd {
	case "servers", "test", "serve", "tools":
		if len(params) != 0 {
			return errors.New("unexpected arguments")
		}
		if cmd == "servers" && !gateway {
			return errors.New("servers requires the Kozar gateway")
		}
	case "call":
		if len(params) < 1 || len(params) > 2 {
			return errors.New("usage: kozar call NAME [JSON|-]")
		}
	case "search", "schema":
		if len(params) != 1 || strings.TrimSpace(params[0]) == "" {
			return errors.New("expected one tool name or search query")
		}
	default:
		return fmt.Errorf("unknown command %q, see kozar --help", cmd)
	}
	if *offset != 0 && (!gateway || (cmd != "search" && cmd != "servers")) {
		return errors.New("--offset is for gateway search or servers")
	}
	if cmd != "serve" {
		var cancel context.CancelFunc
		ctx, cancel = context.WithTimeout(ctx, *timeout)
		defer cancel()
	}
	s, err := connect(ctx, t, gateway, *timeout)
	if err != nil {
		return err
	}
	defer s.Close()
	return execute(ctx, s, gateway, cmd, params, in, out, *timeout, *offset)
}

func manageTargets(path string, reg registry, cmd string, params []string, t target, w io.Writer) error {
	if cmd != "add" && (len(t.Command) > 0 || t.TokenEnv != "" || len(t.Env) > 0) {
		return errors.New("unexpected target settings")
	}
	if cmd == "list" && len(params) == 0 {
		return output(w, reg.summary())
	}
	if len(params) < 1 || !namePattern.MatchString(params[0]) {
		return errors.New("expected a server name using letters, digits, hyphens or underscores")
	}
	name := params[0]
	_, exists := reg[name]
	switch cmd {
	case "add":
		if exists {
			return errors.New("name already registered, remove it before replacing it")
		}
		if len(params) == 2 {
			t.URL = params[1]
		} else if len(params) != 1 {
			return errors.New("usage: kozar add NAME URL or kozar add NAME -- CMD [ARGS]")
		}
		if t.TokenEnv == "KOZAR_TOKEN" {
			return errors.New("KOZAR_TOKEN is reserved for the gateway")
		}
		if err := validateTarget(t); err != nil {
			return err
		}
		reg[name] = t
	case "remove":
		if len(params) != 1 || !exists {
			return errors.New("expected one registered server name")
		}
		delete(reg, name)
	default:
		return errors.New("usage: kozar list")
	}
	if err := saveRegistry(path, reg); err != nil {
		return err
	}
	return output(w, object{"name": name, "action": cmd})
}
