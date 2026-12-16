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
	asJSON := flags.Bool("json", false, "")
	words, guide, err := parseCommands(flags, argv)
	if err != nil {
		return err
	}
	if guide != "" {
		_, err = io.WriteString(out, guide)
		return err
	}
	cmd := words[0]
	params := words[1:]
	if !*asJSON {
		out = humanWriter{out}
	}
	if cmd == "version" {
		if *asJSON {
			return output(out, object{"version": version})
		}
		_, err = fmt.Fprintln(out, version)
		return err
	}
	if *timeout <= 0 || *offset < 0 {
		return errors.New("invalid timeout or offset")
	}
	if cmd == "auth" {
		if *name != "" || *endpoint != "" || *token != "" || *env != "" || *path != "" || *offset != 0 || len(command) > 0 {
			return errors.New("auth uses KOZAR_URL and the OS keyring. See kozar auth --help")
		}
		return authenticate(ctx, params, out, *timeout, signIn)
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
			return errors.New("usage: kozar tools call NAME [JSON|-]")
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
			return errors.New("usage: kozar mcp add NAME URL or kozar mcp add NAME -- CMD [ARGS]")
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
			return errors.New("unknown server or missing name. Run kozar mcp list to see saved servers")
		}
		delete(reg, name)
	default:
		return errors.New("usage: kozar mcp list")
	}
	if err := saveRegistry(path, reg); err != nil {
		return err
	}
	return output(w, object{"name": name, "action": cmd})
}
