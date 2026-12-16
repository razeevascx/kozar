// Command kozar is a local MCP client and stdio bridge.
package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"io"
	"net/url"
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
	// Interactive users need the subcommands. MCP clients use pipes for stdio.
	if len(argv) == 1 && argv[0] == "serve" {
		if file, ok := in.(*os.File); ok {
			if info, err := file.Stat(); err == nil && info.Mode()&os.ModeCharDevice != 0 {
				argv = []string{"serve", "--help"}
			}
		}
	}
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
			return errors.New("provide the server command after --. Example: kozar tools list -- ./my-server")
		}
	}
	localOnly := flags.Bool("local", false, "")
	var include []string
	flags.Func("include", "", func(name string) error {
		if !namePattern.MatchString(name) || slices.Contains(include, name) {
			return errors.New("provide a unique saved server name")
		}
		include = append(include, name)
		return nil
	})
	manual := flags.Bool("no-browser", false, "")
	dryRun := flags.Bool("dry-run", false, "")
	asJSON := flags.Bool("json", false, "")
	words, guide, err := parseCommands(flags, argv)
	if err != nil {
		return err
	}
	if *dryRun && len(words) > 0 && words[0] != "init" && words[0] != "import" {
		return errors.New("use --dry-run with kozar init or kozar import")
	}
	// Never decorate generated shell scripts or the MCP stdio stream.
	if len(words) > 0 && words[0] == "completion" {
		_, err = io.WriteString(out, completionScript(words[1]))
		return err
	}
	dashboard := len(words) > 1 && words[0] == "serve" && (words[1] == "web" || words[1] == "remote")
	bridge := len(words) > 0 && words[0] == "serve" && !dashboard
	if file, ok := out.(*os.File); ok && !*asJSON && !bridge {
		if logo := terminalBanner(file); logo != "" {
			if _, err = io.WriteString(out, logo); err != nil {
				return err
			}
			guide = strings.TrimPrefix(guide, banner)
		}
	}
	if guide != "" {
		_, err = io.WriteString(out, guide)
		return err
	}
	cmd := words[0]
	params := words[1:]
	if cmd == "init" || cmd == "import" {
		invalid := len(params) > 1 || len(command) > 0
		flags.Visit(func(f *flag.Flag) {
			if f.Name != "config" && f.Name != "json" && f.Name != "dry-run" && !(cmd == "import" && (f.Name == "server" || f.Name == "local")) {
				invalid = true
			}
		})
		if invalid {
			return fmt.Errorf("check your options with kozar %s -h", cmd)
		}
		return configureClient(ctx, cmd, params, clientOptions{local: *localOnly, path: *path, server: *name, dry: *dryRun, json: *asJSON}, in, out)
	}
	if dashboard {
		return runDashboard(ctx, params, flags, command, *path, *manual, out, launchBrowser)
	}
	if cmd == "skills" {
		var unsupported bool
		flags.Visit(func(f *flag.Flag) {
			if f.Name != "local" && f.Name != "json" {
				unsupported = true
			}
		})
		if unsupported || len(command) > 0 {
			return fmt.Errorf("%s supports --local and --json. See kozar %s --help", cmd, cmd)
		}
		if len(params) > 1 || len(params) == 1 && params[0] != "install" && params[0] != "add" {
			return errors.New("usage: kozar skills [install] [--local]")
		}
		return installGuide(*localOnly, *asJSON, out)
	}
	if *localOnly && cmd != "list" {
		return errors.New("use --local with kozar mcp list")
	}
	if len(include) > 0 && (cmd != "serve" || *name != "" || *endpoint != "" || len(command) > 0) {
		return errors.New("use kozar mcp serve --include NAME to add a saved server to the gateway bridge")
	}
	if *manual && (cmd != "auth" || len(params) != 1 || params[0] != "login") {
		return errors.New("use --no-browser only with kozar auth login")
	}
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
		return errors.New("use a positive --timeout (for example, 30s) and an --offset of 0 or more")
	}
	if cmd == "auth" {
		if *name != "" || *endpoint != "" || *token != "" || *env != "" || *path != "" || *offset != 0 || len(command) > 0 {
			return errors.New("auth uses KOZAR_URL and the OS keyring. See kozar auth --help")
		}
		return authenticate(ctx, params, out, *timeout, func(ctx context.Context, u *url.URL) (string, error) { return signIn(ctx, u, *manual) })
	}
	t := target{URL: *endpoint, Command: command, TokenEnv: *token}
	if *env != "" {
		t.Env = strings.Split(*env, ",")
	}
	slug, remote := strings.CutPrefix(*name, "remote:")
	if remote && (slug == "" || len(slug) > 128 || strings.TrimSpace(slug) != slug) {
		return errors.New("use remote:SLUG from kozar mcp list")
	}
	manage := cmd == "add" || cmd == "list" || cmd == "remove"
	var reg registry
	if manage || cmd == "sync" || *name != "" && !remote || len(include) > 0 {
		if *path == "" {
			*path, err = configPath()
			if err != nil {
				return err
			}
		}
		if cmd == "sync" {
			toolsMode := len(params) > 0 && params[0] == "tools"
			if (*name != "" && !toolsMode) || *endpoint != "" || *env != "" || *token != "" || *offset != 0 || len(command) > 0 {
				return errors.New("sync uses KOZAR_URL and your saved servers. Run kozar mcp sync [once|clear|tools]")
			}
			if toolsMode {
				if len(params) == 1 {
					return syncToolNames(ctx, *path, *name, *timeout, out, nil)
				}
				if len(params) == 2 && params[1] == "-" && *name != "" {
					return syncToolNames(ctx, *path, *name, *timeout, out, in)
				}
				return errors.New("use kozar mcp sync tools or kozar mcp sync tools --server NAME - for a JSON array of tool names")
			}
			return syncDashboard(ctx, *path, params, out)
		}
		reg, err = loadRegistry(*path)
		if err != nil {
			return err
		}
		if manage {
			if *name != "" || *endpoint != "" {
				return errors.New("supply the target after add, not with --server or --url")
			}
			if cmd == "list" && !*localOnly && len(params) == 0 && len(command) == 0 && *token == "" && *env == "" {
				return listServers(ctx, reg, *timeout, out)
			}
			return manageTargets(*path, reg, cmd, params, t, out)
		}
	}
	if *name != "" {
		if t.URL != "" || len(t.Command) > 0 || t.TokenEnv != "" || len(t.Env) > 0 {
			return errors.New("--server cannot be combined with other target settings")
		}
		if !remote {
			t, err = reg.lookup(*name)
			if err != nil {
				if cmd == "serve" {
					if match := closest(*name, commandChoices["serve"]); match != "" {
						return fmt.Errorf("No saved server named %q. Did you mean %q?", *name, "kozar serve "+match)
					}
				}
				return err
			}
		}
	}
	gateway := remote || *name == "" && t.URL == "" && len(command) == 0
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
			if cmd == "tools" {
				return errors.New("usage: kozar tools list [--server NAME]")
			}
			if cmd == "servers" {
				return errors.New("usage: kozar mcp servers [--offset N]")
			}
			return fmt.Errorf("usage: kozar mcp %s [NAME]", cmd)
		}
		if cmd == "servers" && (!gateway || remote) {
			return errors.New("kozar mcp servers lists gateway connections. Remove direct server options or run kozar mcp list for saved servers")
		}
	case "call":
		if len(params) < 1 || len(params) > 2 {
			return errors.New("usage: kozar tools call NAME [JSON|-]")
		}
	case "search", "schema":
		if len(params) != 1 || strings.TrimSpace(params[0]) == "" {
			if cmd == "search" {
				return errors.New(`usage: kozar tools search "search terms"`)
			}
			return errors.New("usage: kozar tools schema NAME")
		}
	default:
		return fmt.Errorf("unknown command %q, see kozar --help", cmd)
	}
	if *offset != 0 && (remote || !gateway || (cmd != "search" && cmd != "servers")) {
		return errors.New("--offset is for gateway search or servers")
	}
	if cmd != "serve" {
		var cancel context.CancelFunc
		ctx, cancel = context.WithTimeout(ctx, *timeout)
		defer cancel()
	}
	if len(include) > 0 {
		return serveCombined(ctx, t, reg, include, *timeout)
	}
	s, err := connect(ctx, t, gateway, *timeout)
	if err != nil {
		return err
	}
	defer s.Close()
	if remote {
		return executeRemote(ctx, s, slug, cmd, params, in, out, *timeout)
	}
	return execute(ctx, s, gateway, cmd, params, in, out, *timeout, *offset)
}

func manageTargets(path string, reg registry, cmd string, params []string, t target, w io.Writer) error {
	if cmd != "add" && (len(t.Command) > 0 || t.TokenEnv != "" || len(t.Env) > 0) {
		return errors.New("unexpected target settings")
	}
	if cmd == "remove" && len(params) != 1 {
		return errors.New("usage: kozar mcp remove NAME")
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
			return fmt.Errorf("%s is already saved. Choose another name or run kozar mcp remove %s first", name, name)
		}
		if len(params) == 2 {
			t.URL = params[1]
		} else if len(params) != 1 {
			return errors.New("usage: kozar mcp add NAME URL or kozar mcp add NAME -- CMD [ARGS]")
		}
		if strings.EqualFold(t.TokenEnv, "KOZAR_TOKEN") {
			return errors.New("KOZAR_TOKEN is reserved for the gateway")
		}
		if err := validateTarget(t); err != nil {
			return err
		}
		reg[name] = t
	case "remove":
		if !exists {
			return fmt.Errorf("no saved server named %q. Run kozar mcp list to see saved servers", name)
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
