package main

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/pelletier/go-toml/v2"
)

var clientNames = []string{"cursor", "claude", "vscode", "gemini", "codex", "json"}

const clientHelp = `
  1. cursor   ~/.cursor/mcp.json
  2. claude   .mcp.json in this project (Claude Code)
  3. vscode   .vscode/mcp.json in this project
  4. gemini   ~/.gemini/settings.json
  5. codex    $CODEX_HOME/config.toml or ~/.codex/config.toml
     json     Any mcpServers JSON file specified with --config PATH

Use --config to select another client file. Use --dry-run to preview changes.
`

type clientOptions struct {
	path, server     string
	dry, json, local bool
}

func clientChoice(choice string) string {
	choice = strings.ToLower(strings.TrimSpace(choice))
	for i, name := range clientNames[:len(clientNames)-1] {
		if choice == strconv.Itoa(i+1) {
			return name
		}
	}
	return choice
}

func chooseClient(cmd string, in io.Reader, out io.Writer) (string, error) {
	fmt.Fprintln(out, "Choose your AI client")
	labels := []string{"Cursor · user settings", "Claude Code · current project", "VS Code · current project", "Gemini CLI · user settings", "Codex · user settings"}
	for i, label := range labels {
		if cmd == "import" {
			if path, err := clientPath(clientNames[i]); err == nil {
				if _, err := os.Stat(path); errors.Is(err, os.ErrNotExist) {
					label += " (no config found)"
				}
			}
		}
		fmt.Fprintf(out, "  %d. %s\n", i+1, label)
	}
	fmt.Fprint(out, "Enter a number or client name. Press Enter to cancel. ")
	if in == nil {
		return "", errors.New("choose a client or specify --config PATH")
	}
	scanner := bufio.NewScanner(in)
	if !scanner.Scan() || strings.TrimSpace(scanner.Text()) == "" {
		return "", errors.New("setup cancelled")
	}
	choice := clientChoice(scanner.Text())
	if slices.Contains(clientNames, choice) {
		return choice, nil
	}
	return "", errors.New("choose a client from the list")
}

func clientPath(client string) (string, error) {
	switch client {
	case "claude":
		return ".mcp.json", nil
	case "vscode":
		return filepath.Join(".vscode", "mcp.json"), nil
	case "json":
		return "", errors.New("provide an MCP client file with --config PATH")
	case "codex":
		if home := os.Getenv("CODEX_HOME"); home != "" {
			return filepath.Join(home, "config.toml"), nil
		}
	}
	home, err := os.UserHomeDir()
	if err != nil {
		return "", err
	}
	switch client {
	case "cursor":
		return filepath.Join(home, ".cursor", "mcp.json"), nil
	case "codex":
		return filepath.Join(home, ".codex", "config.toml"), nil
	case "gemini":
		return filepath.Join(home, ".gemini", "settings.json"), nil
	}
	return "", errors.New("unsupported client")
}

func configureClient(ctx context.Context, cmd string, args []string, opts clientOptions, in io.Reader, out io.Writer) error {
	client := "json"
	var err error
	if len(args) > 0 {
		client = args[0]
	} else if opts.path != "" {
		if filepath.Ext(opts.path) == ".toml" {
			client = "codex"
		}
	} else {
		if opts.json {
			return errors.New("choose a client name or --config PATH with --json")
		}
		client, err = chooseClient(cmd, in, out)
		if err != nil {
			return err
		}
	}
	explicitPath := opts.path != ""
	if opts.path == "" {
		opts.path, err = clientPath(client)
		if err != nil {
			return err
		}
	}
	dest, err := configPath()
	if err != nil {
		return err
	}
	file, err := filepath.Abs(opts.path)
	if err != nil {
		return err
	}
	if filepath.Clean(dest) == file {
		return errors.New("choose your AI client configuration, not Kozar’s servers.json")
	}
	raw, err := readClientFile(file)
	if cmd == "import" && errors.Is(err, os.ErrNotExist) {
		if explicitPath {
			return fmt.Errorf("no client config found at %s. Check the path after --config", clean(file))
		}
		if opts.json {
			return output(out, object{"dryRun": opts.dry, "servers": []string{}, "skipped": []importSkip{}, "missingConfig": file})
		}
		fmt.Fprintln(out, "Nothing to import. No client config found at", clean(file))
		if client == "cursor" {
			fmt.Fprintln(out, "For a project config, try kozar import cursor --config .cursor/mcp.json.")
		} else {
			fmt.Fprintln(out, "Use kozar import --config PATH to select a different client file.")
		}
		return nil
	}
	if err != nil && !(cmd == "init" && errors.Is(err, os.ErrNotExist)) {
		return err
	}
	cfg, err := decodeClient(client, raw)
	if err != nil {
		return err
	}
	if cmd == "import" {
		return importServers(ctx, cfg.servers, dest, opts, out)
	}
	return initClient(cfg, file, opts, out)
}

func readClientFile(path string) ([]byte, error) {
	info, err := os.Lstat(path)
	if err != nil {
		return nil, err
	}
	if !info.Mode().IsRegular() {
		return nil, errors.New("choose a regular client configuration file without symlinks")
	}
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	const limit = 8 << 20
	raw, err := io.ReadAll(io.LimitReader(f, limit+1))
	if err != nil {
		return nil, err
	}
	if len(raw) > limit || !utf8.Valid(raw) {
		return nil, errors.New("expected a UTF-8 client configuration up to 8 MiB")
	}
	if len(bytes.TrimSpace(raw)) == 0 {
		return nil, errors.New("empty client file. Start with a valid configuration or choose a new path")
	}
	return raw, nil
}

type clientConfig struct {
	client, key     string
	raw             []byte
	fields, servers map[string]json.RawMessage
}

// Reject duplicate fields instead of silently losing an existing configuration.
func jsonFields(raw []byte) (map[string]json.RawMessage, error) {
	invalid := errors.New("expected a JSON object with unique keys. Check for comments, duplicate keys or trailing commas")
	if !json.Valid(raw) {
		return nil, invalid
	}
	decoder := json.NewDecoder(bytes.NewReader(raw))
	if tok, err := decoder.Token(); err != nil || tok != json.Delim('{') {
		return nil, invalid
	}
	fields := map[string]json.RawMessage{}
	for decoder.More() {
		tok, err := decoder.Token()
		key, ok := tok.(string)
		if err != nil || !ok || fields[key] != nil {
			return nil, invalid
		}
		var value json.RawMessage
		if decoder.Decode(&value) != nil {
			return nil, invalid
		}
		fields[key] = value
	}
	return fields, nil
}

func decodeClient(client string, raw []byte) (clientConfig, error) {
	cfg := clientConfig{client: client, key: "mcpServers", raw: raw, fields: map[string]json.RawMessage{}, servers: map[string]json.RawMessage{}}
	if client == "vscode" {
		cfg.key = "servers"
	}
	if client == "codex" {
		cfg.key = "mcp_servers"
		var parsed struct {
			Servers map[string]any `toml:"mcp_servers"`
		}
		if toml.Unmarshal(raw, &parsed) != nil {
			return cfg, errors.New("invalid Codex TOML configuration")
		}
		for name, value := range parsed.Servers {
			encoded, err := json.Marshal(value)
			if err != nil {
				return cfg, errors.New("invalid Codex server entry")
			}
			cfg.servers[name] = encoded
		}
		return cfg, nil
	}
	if raw == nil {
		return cfg, nil
	}
	var err error
	cfg.fields, err = jsonFields(raw)
	if err != nil {
		return cfg, err
	}
	if client == "json" && cfg.fields["servers"] != nil && cfg.fields["mcpServers"] == nil {
		cfg.key = "servers"
		cfg.client = "vscode"
	}
	if section, ok := cfg.fields[cfg.key]; ok {
		cfg.servers, err = jsonFields(section)
	}
	return cfg, err
}

func initClient(cfg clientConfig, path string, opts clientOptions, out io.Writer) error {
	endpoint := gatewayURL()
	if err := validateTarget(target{URL: endpoint}); err != nil {
		return err
	}
	if strings.Contains(endpoint, "?") {
		return errors.New("use a gateway URL without query parameters")
	}
	entry := map[string]string{"url": endpoint}
	switch cfg.client {
	case "claude", "vscode":
		entry["type"] = "http"
	case "gemini":
		entry = map[string]string{"httpUrl": endpoint}
	}
	status := "added"
	for name, raw := range cfg.servers {
		if !strings.EqualFold(name, "kozar") {
			continue
		}
		var existing map[string]any
		if json.Unmarshal(raw, &existing) != nil || existing["url"] != endpoint && existing["httpUrl"] != endpoint {
			return errors.New("a different Kozar entry already exists. Review your client settings before trying again")
		}
		status = "unchanged"
	}
	if status == "added" {
		updated, err := cfg.withGateway(entry)
		if err != nil {
			return err
		}
		if opts.dry {
			status = "planned"
		} else {
			err = writePrivateFile(path, func(f *os.File) error {
				current, readErr := readClientFile(path)
				if cfg.raw == nil && !errors.Is(readErr, os.ErrNotExist) || cfg.raw != nil && (readErr != nil || !bytes.Equal(current, cfg.raw)) {
					return errors.New("client configuration changed during setup. Run kozar init again")
				}
				_, err := f.Write(updated)
				return err
			})
			if err != nil {
				return err
			}
		}
	}
	if opts.json {
		return output(out, object{"status": status, "path": path})
	}
	switch status {
	case "planned":
		fmt.Fprintln(out, "Would add Kozar to", clean(path))
	case "unchanged":
		fmt.Fprintln(out, "Kozar is already configured in", clean(path))
	default:
		fmt.Fprintln(out, "Added Kozar to", clean(path))
	}
	if !opts.dry {
		fmt.Fprintln(out, "Restart your AI client, enable Kozar and sign in when prompted.")
	}
	return nil
}

func (cfg clientConfig) withGateway(entry map[string]string) ([]byte, error) {
	if cfg.client == "codex" {
		block, err := toml.Marshal(entry)
		if err != nil {
			return nil, err
		}
		updated := append(slices.Clone(cfg.raw), []byte("\n[mcp_servers.kozar]\n")...)
		updated = append(updated, block...)
		if _, err := decodeClient("codex", updated); err != nil {
			return nil, errors.New("could not safely merge Codex settings. Existing file left unchanged")
		}
		return updated, nil
	}
	encoded, err := json.Marshal(entry)
	if err != nil {
		return nil, err
	}
	cfg.servers["kozar"] = encoded
	cfg.fields[cfg.key], err = json.Marshal(cfg.servers)
	if err != nil {
		return nil, err
	}
	var buf bytes.Buffer
	enc := json.NewEncoder(&buf)
	enc.SetIndent("", "  ")
	enc.SetEscapeHTML(false)
	err = enc.Encode(cfg.fields)
	return buf.Bytes(), err
}
